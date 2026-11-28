import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, X, ShieldAlert } from 'lucide-react';

import HeaderBar from './components/HeaderBar';
import GeminiWorkspace from './components/GeminiWorkspace';
import SidebarDrawer from './components/SidebarDrawer';

import {
  DEFAULT_MODELS,
  fetchGroqModels,
  streamGroqChat,
  refinePromptWithGroq,
} from './utils/groqClient';
import {
  DEFAULT_GEMINI_MODELS,
  fetchGeminiModels,
  streamGeminiChat,
  compactWithGemini,
  refinePromptWithGemini,
} from './utils/geminiClient';
import { analyzePrompt } from './utils/promptAnalyzer';
import {
  calculateContextUsage,
  buildSlidingWindowPayload,
  compactConversationWithGroq,
  estimateTokens,
} from './utils/contextManager';

const DEFAULT_PARAMS = {
  temperature: 0.7,
  maxCompletionTokens: 2048,
  topP: 1.0,
  reasoningEffort: 'none',
  stopSequences: [],
  jsonMode: false,
  contextBudget: 'max',
};

export default function App() {
  // 1. API Keys State (Groq & Google Gemini)
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('groq_api_key') || '';
  });
  const [keyStatus, setKeyStatus] = useState('empty');

  const [geminiApiKey, setGeminiApiKey] = useState(() => {
    return localStorage.getItem('gemini_api_key') || '';
  });
  const [geminiKeyStatus, setGeminiKeyStatus] = useState('empty');

  // 2. Models State (Default to explicit flagship model)
  const [models, setModels] = useState([...DEFAULT_MODELS, ...DEFAULT_GEMINI_MODELS]);
  const [selectedModel, setSelectedModel] = useState('llama-3.3-70b-versatile');
  const [isRefreshingModels, setIsRefreshingModels] = useState(false);

  // 3. User Prompt, System State & File/Image Attachments
  const [prompt, setPrompt] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [attachedFiles, setAttachedFiles] = useState([]);

  // 4. Parameter State
  const [parameters, setParameters] = useState(DEFAULT_PARAMS);

  // 5. Conversation History & Inference State
  const [chatHistory, setChatHistory] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [response, setResponse] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [telemetry, setTelemetry] = useState(null);

  // 6. Refinement & Compaction State
  const [isRefining, setIsRefining] = useState(false);
  const [refinementData, setRefinementData] = useState('');
  const [isCompacting, setIsCompacting] = useState(false);
  const [unavailableModelIds, setUnavailableModelIds] = useState(() => {
    try {
      const stored = localStorage.getItem('unavailable_model_ids');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  // 7. Sidebar Drawer State: null | 'analyzer' | 'parameters' | 'system' | 'vault'
  const [activeSidebarTab, setActiveSidebarTab] = useState(null);

  // 8. Error / Notification Toast
  const [errorToast, setErrorToast] = useState(null);

  const abortControllerRef = useRef(null);

  // Dynamic Real-Time Prompt Heuristic Analysis
  const promptToAnalyze = prompt.trim() || (chatHistory.length > 0 ? chatHistory[chatHistory.length - 1].userPrompt : '');
  const analysis = analyzePrompt(promptToAnalyze, systemPrompt);

  // Sync models across active providers
  const syncClusterModels = async (currentGroqKey, currentGeminiKey) => {
    setIsRefreshingModels(true);
    let combined = [];

    // 1. Fetch Groq Models
    if (currentGroqKey && currentGroqKey.trim()) {
      try {
        const groqList = await fetchGroqModels(currentGroqKey.trim());
        combined.push(...groqList);
        setKeyStatus('connected');
      } catch (err) {
        console.warn('Groq sync failed:', err.message);
        setKeyStatus('invalid');
      }
    } else {
      setKeyStatus('empty');
    }

    // 2. Fetch Gemini Models
    if (currentGeminiKey && currentGeminiKey.trim()) {
      try {
        const geminiList = await fetchGeminiModels(currentGeminiKey.trim());
        combined.push(...geminiList);
        setGeminiKeyStatus('connected');
      } catch (err) {
        console.warn('Gemini sync failed:', err.message);
        setGeminiKeyStatus('invalid');
      }
    } else {
      setGeminiKeyStatus('empty');
    }

    // If no models were fetched, show combined default models
    if (combined.length === 0) {
      if (currentGroqKey && currentGroqKey.trim()) combined.push(...DEFAULT_MODELS);
      if (currentGeminiKey && currentGeminiKey.trim()) combined.push(...DEFAULT_GEMINI_MODELS);
      if (combined.length === 0) {
        combined = [...DEFAULT_MODELS, ...DEFAULT_GEMINI_MODELS];
      }
    }

    // Filter out any models previously confirmed unavailable/decommissioned
    const activeClean = combined.filter((m) => !unavailableModelIds.has(m.id));
    setModels(activeClean);
    setSelectedModel((prev) => (activeClean.some((m) => m.id === prev) ? prev : (activeClean[0]?.id || 'llama-3.3-70b-versatile')));
    setIsRefreshingModels(false);
    return activeClean;
  };

  const handleRemoveModel = (modelIdToRemove) => {
    setUnavailableModelIds((prev) => {
      const next = new Set(prev);
      next.add(modelIdToRemove);
      try {
        localStorage.setItem('unavailable_model_ids', JSON.stringify([...next]));
      } catch {}
      return next;
    });
    setModels((prev) => {
      const remaining = prev.filter((m) => m.id !== modelIdToRemove);
      if (selectedModel === modelIdToRemove) {
        setSelectedModel(remaining[0]?.id || 'llama-3.3-70b-versatile');
      }
      return remaining;
    });
    showToast('Model Removed', `'${modelIdToRemove}' removed from list.`, 'info');
  };

  // Initial sync on mount
  useEffect(() => {
    syncClusterModels(apiKey, geminiApiKey);
  }, []);

  const handleSaveKey = async () => {
    const trimmed = apiKey.trim();
    localStorage.setItem('groq_api_key', trimmed);
    if (!trimmed) {
      setKeyStatus('empty');
      showToast('Groq Key Cleared', 'Removed Groq API Key.', 'info');
      await syncClusterModels('', geminiApiKey);
      return;
    }
    setIsRefreshingModels(true);
    try {
      const fetched = await fetchGroqModels(trimmed);
      setKeyStatus('connected');
      showToast('Groq Connected', `Loaded ${fetched.length} Groq models.`, 'success');
      await syncClusterModels(trimmed, geminiApiKey);
    } catch (err) {
      setKeyStatus('invalid');
      showToast('Groq Authentication Failed', err.message || 'Invalid Groq API key.', 'error');
    } finally {
      setIsRefreshingModels(false);
    }
  };

  const handleSaveGeminiKey = async () => {
    const trimmed = geminiApiKey.trim();
    localStorage.setItem('gemini_api_key', trimmed);
    if (!trimmed) {
      setGeminiKeyStatus('empty');
      showToast('Gemini Key Cleared', 'Removed Google Gemini API Key.', 'info');
      await syncClusterModels(apiKey, '');
      return;
    }
    setIsRefreshingModels(true);
    try {
      const fetched = await fetchGeminiModels(trimmed);
      setGeminiKeyStatus('connected');
      showToast('Gemini Connected', `Connected! Loaded ${fetched.length} Gemini models.`, 'success');
      await syncClusterModels(apiKey, trimmed);
    } catch (err) {
      setGeminiKeyStatus('invalid');
      showToast('Gemini Authentication Failed', err.message || 'Invalid Gemini API key.', 'error');
    } finally {
      setIsRefreshingModels(false);
    }
  };

  const handleRefreshModels = async () => {
    if (!apiKey && !geminiApiKey) {
      showToast('No API Key', 'Please enter a Groq or Gemini API key in Vault.', 'warning');
      setActiveSidebarTab('vault');
      return;
    }
    const synced = await syncClusterModels(apiKey, geminiApiKey);
    showToast('Clusters Synced', `Synchronized ${synced.length} models across active providers.`, 'success');
  };

  const showToast = (title, message, type = 'error') => {
    setErrorToast({ title, message, type });
    setTimeout(() => {
      setErrorToast((prev) => (prev?.title === title ? null : prev));
    }, 4500);
  };

  const isModelAccessError = (errMsg) => {
    if (!errMsg) return false;
    const lower = errMsg.toLowerCase();
    return (
      lower.includes('does not exist') ||
      lower.includes('not have access') ||
      lower.includes('model_not_found') ||
      lower.includes('model not found') ||
      lower.includes('decommissioned') ||
      lower.includes('deprecated') ||
      lower.includes('permission denied') ||
      lower.includes('unauthorized') ||
      lower.includes('invalid model') ||
      lower.includes('access to it')
    );
  };

  const handleRefineWithGroq = async () => {
    if (!apiKey && !geminiApiKey) {
      showToast('API Key Required', 'Save a Groq or Gemini API key in the Vault first.', 'warning');
      setActiveSidebarTab('vault');
      return;
    }
    if (!prompt.trim()) {
      showToast('Empty Prompt', 'Write or paste a prompt before requesting refinement.', 'warning');
      return;
    }
    setIsRefining(true);
    setRefinementData('');
    try {
      if (apiKey && apiKey.trim()) {
        const workingModel =
          models.find((m) => m.provider === 'groq' && !unavailableModelIds.has(m.id))?.id ||
          'llama-3.3-70b-versatile';

        const critique = await refinePromptWithGroq({
          apiKey,
          prompt,
          currentParadigm: analysis.paradigm,
          model: workingModel,
        });
        setRefinementData(critique);
      } else {
        const workingModel =
          models.find((m) => m.provider === 'gemini' && !unavailableModelIds.has(m.id))?.id ||
          'gemini-2.5-flash';

        const critique = await refinePromptWithGemini({
          apiKey: geminiApiKey,
          prompt,
          currentParadigm: analysis.paradigm,
          model: workingModel,
        });
        setRefinementData(critique);
      }
    } catch (err) {
      showToast('Refinement Error', err.message, 'error');
    } finally {
      setIsRefining(false);
    }
  };

  const handleApplyRefinedPrompt = () => {
    if (!refinementData) return;
    const match = refinementData.match(/```(?:markdown|text|json)?\s*([\s\S]*?)```/);
    if (match && match[1]) {
      setPrompt(match[1].trim());
      showToast('Applied', 'Upgraded prompt inserted into workspace.', 'success');
    } else {
      setPrompt(refinementData);
    }
    setActiveSidebarTab(null);
  };

  const handleTogglePin = (turnId) => {
    setChatHistory((prev) =>
      prev.map((t) => (t.id === turnId ? { ...t, pinned: !t.pinned } : t))
    );
  };

  const handleToggleMute = (turnId) => {
    setChatHistory((prev) =>
      prev.map((t) => (t.id === turnId ? { ...t, muted: !t.muted } : t))
    );
  };

  const handleCompactContext = async () => {
    if (!apiKey && !geminiApiKey) {
      showToast('API Key Required', 'Save a Groq or Gemini API key in Vault to compact context.', 'warning');
      setActiveSidebarTab('vault');
      return;
    }
    const activeTurns = chatHistory.filter((t) => !t.muted && (t.userPrompt || t.response));
    if (activeTurns.length < 2) {
      showToast('Context Too Short', 'At least 2 active turns are required to compact.', 'warning');
      return;
    }

    setIsCompacting(true);
    try {
      let summary = '';
      let workingModel = '';

      if (apiKey && apiKey.trim()) {
        workingModel =
          models.find((m) => m.provider === 'groq' && !unavailableModelIds.has(m.id))?.id ||
          'llama-3.3-70b-versatile';

        summary = await compactConversationWithGroq({
          apiKey,
          chatHistory,
          systemPrompt,
          model: workingModel,
        });
      } else {
        workingModel =
          models.find((m) => m.provider === 'gemini' && !unavailableModelIds.has(m.id))?.id ||
          'gemini-2.5-flash';

        summary = await compactWithGemini({
          apiKey: geminiApiKey,
          chatHistory,
          systemPrompt,
          model: workingModel,
        });
      }

      const summaryTurn = {
        id: `compact-${Date.now()}`,
        userPrompt: 'Context Summary Memory Block',
        analysis: { paradigm: 'Few-Shot', demonstrationCount: 0 },
        response: summary,
        reasoning: '',
        telemetry: {
          promptTokens: estimateTokens(summary),
          completionTokens: estimateTokens(summary),
          speedTokPerSec: 0,
          totalTimeMs: 0,
          ttftMs: 0,
        },
        model: workingModel,
        isStreaming: false,
        isSummary: true,
        pinned: true,
        userTokens: estimateTokens('Context Summary Memory Block'),
        responseTokens: estimateTokens(summary),
      };

      // Keep previously pinned turns and append the summary block, replacing unpinned turns
      const retainedPinned = chatHistory.filter((t) => t.pinned);
      setChatHistory([...retainedPinned, summaryTurn]);
      showToast('Context Compacted', 'Active turns condensed into high-density memory block.', 'success');
    } catch (err) {
      showToast('Compaction Error', err.message, 'error');
    } finally {
      setIsCompacting(false);
    }
  };

  const handleRunInference = async (customPrompt) => {
    const textToRun = (customPrompt !== undefined ? customPrompt : prompt).trim();
    if (!apiKey && !geminiApiKey) {
      showToast('API Key Required', 'Please enter a Groq or Google Gemini API Key in Vault to begin.', 'warning');
      setActiveSidebarTab('vault');
      return;
    }
    if (!textToRun && attachedFiles.length === 0) {
      showToast('Empty Prompt', 'Please enter a prompt or attach a file/image to execute.', 'warning');
      return;
    }

    const images = attachedFiles.filter((f) => f.type === 'image');
    const textFiles = attachedFiles.filter((f) => f.type === 'text');

    // Selected model directly
    let effectiveModelId = selectedModel;
    let currentModelObj = models.find((m) => m.id === effectiveModelId) || models[0];

    // If candidate model is Gemini but user only has Groq, or vice-versa, switch appropriately
    const isModelGemini = currentModelObj?.provider === 'gemini' || effectiveModelId.startsWith('gemini');
    if (isModelGemini && !geminiApiKey && apiKey) {
      const groqFallback = models.find((m) => m.provider === 'groq') || DEFAULT_MODELS[0];
      effectiveModelId = groqFallback.id;
      currentModelObj = groqFallback;
    } else if (!isModelGemini && !apiKey && geminiApiKey) {
      const geminiFallback = models.find((m) => m.provider === 'gemini') || DEFAULT_GEMINI_MODELS[0];
      effectiveModelId = geminiFallback.id;
      currentModelObj = geminiFallback;
    }

    // Build payload content
    let fullTextPrompt = textToRun;
    if (textFiles.length > 0) {
      const docsBlock = textFiles
        .map((f) => `--- Attached File: ${f.name} ---\n\`\`\`${f.extension || ''}\n${f.content}\n\`\`\``)
        .join('\n\n');
      fullTextPrompt = fullTextPrompt ? `${docsBlock}\n\nUser Question:\n${fullTextPrompt}` : docsBlock;
    }

    let newPromptPayload;
    if (images.length > 0) {
      newPromptPayload = [
        {
          type: 'text',
          text: fullTextPrompt || 'Please inspect and analyze this attached image in detail.',
        },
      ];
      images.forEach((img) => {
        newPromptPayload.push({
          type: 'image_url',
          image_url: { url: img.dataUrl },
        });
      });
    } else {
      newPromptPayload = fullTextPrompt;
    }

    const promptTextForTokens = fullTextPrompt + (images.length > 0 ? ' [image]' : '');
    const estUserTokens = estimateTokens(promptTextForTokens);

    // 1. Immediately clear prompt input box and attachments
    setPrompt('');
    setAttachedFiles([]);

    // 2. Create new turn in chat history with initial token estimation
    const turnId = Date.now().toString();
    const newTurn = {
      id: turnId,
      userPrompt: textToRun || (images.length > 0 ? `[Analyzed ${images.length} Image${images.length > 1 ? 's' : ''}]` : `[Attached ${textFiles.length} File${textFiles.length > 1 ? 's' : ''}]`),
      attachedImages: images,
      attachedFiles: textFiles,
      payloadContent: newPromptPayload,
      userTokens: estUserTokens,
      responseTokens: 0,
      analysis: analyzePrompt(textToRun, systemPrompt),
      response: '',
      reasoning: '',
      telemetry: null,
      model: effectiveModelId,
      routedReason: null,
      isStreaming: true,
      pinned: false,
      muted: false,
    };

    setChatHistory((prev) => [...prev, newTurn]);
    setIsStreaming(true);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    // 3. Assemble sliding window conversation payload
    let { messages, omittedCount } = buildSlidingWindowPayload({
      systemPrompt,
      chatHistory,
      newPrompt: textToRun,
      newPromptPayload,
      contextBudget: parameters.contextBudget,
      maxCompletionTokens: parameters.maxCompletionTokens,
      modelContextWindow: currentModelObj?.context_window || 131072,
    });

    if (omittedCount > 0) {
      console.info(`[Sliding Window] Pruned ${omittedCount} older turn(s) for context budget.`);
    }

    // Auto-fallback retry loop: if any model returns an access / 404 error, seamlessly reroute to another model in the cluster
    let candidateModelId = effectiveModelId;
    let candidateModelObj = currentModelObj;
    let succeeded = false;
    let attempts = 0;
    const maxAttempts = Math.min(4, Math.max(1, models.length));
    const failedThisTurn = new Set(unavailableModelIds);

    try {
      while (attempts < maxAttempts && !succeeded) {
        attempts++;
        try {
          const isGemini = candidateModelObj?.provider === 'gemini' || candidateModelId.startsWith('gemini');

          if (isGemini) {
            await streamGeminiChat({
              apiKey: geminiApiKey,
              model: candidateModelId,
              messages,
              systemPrompt,
              temperature: parameters.temperature,
              maxCompletionTokens: parameters.maxCompletionTokens,
              topP: parameters.topP,
              onChunk: (chunk, acc) => {
                setChatHistory((prev) =>
                  prev.map((t) => (t.id === turnId ? { ...t, response: acc } : t))
                );
              },
              onReasoning: (chunk, acc) => {
                setChatHistory((prev) =>
                  prev.map((t) => (t.id === turnId ? { ...t, reasoning: acc } : t))
                );
              },
              onUsage: (telemetryData) => {
                setChatHistory((prev) =>
                  prev.map((t) =>
                    t.id === turnId
                      ? {
                          ...t,
                          telemetry: telemetryData,
                          responseTokens: telemetryData.completionTokens || estimateTokens(t.response),
                        }
                      : t
                  )
                );
              },
              signal: abortControllerRef.current.signal,
            });
          } else {
            await streamGroqChat({
              apiKey,
              model: candidateModelId,
              messages,
              temperature: parameters.temperature,
              maxCompletionTokens: parameters.maxCompletionTokens,
              topP: parameters.topP,
              reasoningEffort: parameters.reasoningEffort,
              stopSequences: parameters.stopSequences,
              jsonMode: parameters.jsonMode,
              onChunk: (chunk, acc) => {
                setChatHistory((prev) =>
                  prev.map((t) => (t.id === turnId ? { ...t, response: acc } : t))
                );
              },
              onReasoning: (chunk, acc) => {
                setChatHistory((prev) =>
                  prev.map((t) => (t.id === turnId ? { ...t, reasoning: acc } : t))
                );
              },
              onUsage: (telemetryData) => {
                setChatHistory((prev) =>
                  prev.map((t) =>
                    t.id === turnId
                      ? {
                          ...t,
                          telemetry: telemetryData,
                          responseTokens: telemetryData.completionTokens || estimateTokens(t.response),
                        }
                      : t
                  )
                );
              },
              signal: abortControllerRef.current.signal,
            });
          }

          succeeded = true;
        } catch (err) {
          if (err.name === 'AbortError') {
            return;
          }

          const isAccessErr = isModelAccessError(err.message);
          if (isAccessErr) {
            failedThisTurn.add(candidateModelId);
            setUnavailableModelIds((prev) => {
              const next = new Set(prev);
              next.add(candidateModelId);
              try {
                localStorage.setItem('unavailable_model_ids', JSON.stringify([...next]));
              } catch {}
              return next;
            });

            // Permanently remove broken model from list so it is never shown again
            setModels((prev) => prev.filter((m) => m.id !== candidateModelId));

            const fallback = models.find(
              (m) =>
                m.id !== candidateModelId &&
                !failedThisTurn.has(m.id) &&
                ((m.provider === 'gemini' && geminiApiKey) || (m.provider === 'groq' && apiKey))
            ) || models.find((m) => m.id !== candidateModelId && !failedThisTurn.has(m.id));

            if (fallback && attempts < maxAttempts) {
              const previousFailed = candidateModelId;
              candidateModelId = fallback.id;
              candidateModelObj = fallback;
              setSelectedModel(fallback.id);

              showToast(
                'Model Removed',
                `'${previousFailed}' does not work and has been removed from the list. Switched to '${fallback.name || fallback.id}'.`,
                'warning'
              );

              // Update turn item with the new fallback model
              setChatHistory((prev) =>
                prev.map((t) =>
                  t.id === turnId
                    ? {
                        ...t,
                        model: candidateModelId,
                        routedReason: null,
                        response: '',
                        reasoning: '',
                      }
                    : t
                )
              );

              // Rebuild payload with the fallback model's context window
              const rebuilt = buildSlidingWindowPayload({
                systemPrompt,
                chatHistory,
                newPrompt: textToRun,
                newPromptPayload,
                contextBudget: parameters.contextBudget,
                maxCompletionTokens: parameters.maxCompletionTokens,
                modelContextWindow: candidateModelObj?.context_window || 131072,
              });
              messages = rebuilt.messages;

              // Retry next iteration with candidateModelId
              continue;
            }
          }

          // If not an access error or no fallback was found, report error
          showToast('Inference Error', err.message, 'error');
          break;
        }
      }
    } finally {
      setIsStreaming(false);
      setChatHistory((prev) =>
        prev.map((t) =>
          t.id === turnId
            ? {
                ...t,
                isStreaming: false,
                responseTokens: t.telemetry?.completionTokens || estimateTokens(t.response),
              }
            : t
        )
      );
    }
  };

  const handleNewChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsStreaming(false);
    setChatHistory([]);
    setPrompt('');
    setAttachedFiles([]);
    showToast('New Chat', 'Started a fresh conversation session.', 'success');
  };

  const handleStopInference = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsStreaming(false);
    setChatHistory((prev) =>
      prev.map((t) => (t.isStreaming ? { ...t, isStreaming: false } : t))
    );
  };

  const handleResetDefaults = () => {
    setParameters(DEFAULT_PARAMS);
    showToast('Reset', 'Parameters restored to defaults.', 'success');
  };

  const visibleModels = models.filter((m) => !unavailableModelIds.has(m.id));
  const currentModelObj = visibleModels.find((m) => m.id === selectedModel) || visibleModels[0] || models[0];

  const contextUsage = calculateContextUsage({
    systemPrompt,
    chatHistory,
    draftPrompt: prompt + (attachedFiles.length > 0 ? ' [files]' : ''),
    modelContextWindow: currentModelObj?.context_window || 131072,
    contextBudget: parameters.contextBudget,
    maxCompletionTokens: parameters.maxCompletionTokens,
  });

  const overallKeyStatus =
    keyStatus === 'connected' || geminiKeyStatus === 'connected'
      ? 'connected'
      : (keyStatus === 'invalid' && geminiKeyStatus === 'invalid')
      ? 'invalid'
      : (keyStatus === 'invalid' && !geminiApiKey) || (geminiKeyStatus === 'invalid' && !apiKey)
      ? 'invalid'
      : 'empty';

  return (
    <div className="min-h-screen bg-[#121110] text-[#FAF7F2] flex flex-col font-sans selection:bg-terracotta/20 selection:text-terracotta">
      
      {/* 1. Header with Logo, BRAIN Title & Tools */}
      <HeaderBar
        apiKey={apiKey || geminiApiKey}
        keyStatus={overallKeyStatus}
        models={visibleModels}
        selectedModel={selectedModel}
        setSelectedModel={setSelectedModel}
        onRemoveModel={handleRemoveModel}
        analysis={analysis}
        activeSidebarTab={activeSidebarTab}
        setActiveSidebarTab={setActiveSidebarTab}
        onNewChat={handleNewChat}
      />

      {/* 2. Clean Gemini-Style Main Workspace */}
      <main className="flex-1 flex flex-col px-4 sm:px-6">
        <GeminiWorkspace
          prompt={prompt}
          setPrompt={setPrompt}
          systemPrompt={systemPrompt}
          onRunInference={handleRunInference}
          onStopInference={handleStopInference}
          isStreaming={isStreaming}
          chatHistory={chatHistory}
          selectedModel={selectedModel}
          analysis={analysis}
          onOpenSidebarTab={(tab) => setActiveSidebarTab(tab)}
          onNewChat={handleNewChat}
          onClearResponse={handleNewChat}
          // File & Image Attachments
          attachedFiles={attachedFiles}
          setAttachedFiles={setAttachedFiles}
          // Context Window Management Props
          contextUsage={contextUsage}
          parameters={parameters}
          onTogglePin={handleTogglePin}
          onToggleMute={handleToggleMute}
          onCompactContext={handleCompactContext}
          isCompacting={isCompacting}
        />
      </main>

      {/* 3. Sliding Sidebar Drawer with Tabs (Analyzer, Parameters, System, Vault) */}
      <AnimatePresence>
        {activeSidebarTab && (
          <SidebarDrawer
            isOpen={Boolean(activeSidebarTab)}
            activeTab={activeSidebarTab}
            setActiveTab={setActiveSidebarTab}
            onClose={() => setActiveSidebarTab(null)}
            // Analyzer
            analysis={analysis}
            onRefineWithGroq={handleRefineWithGroq}
            refinementData={refinementData}
            isRefining={isRefining}
            onApplyRefinedPrompt={handleApplyRefinedPrompt}
            // System
            systemPrompt={systemPrompt}
            setSystemPrompt={setSystemPrompt}
            // Parameters
            models={visibleModels}
            selectedModel={selectedModel}
            setSelectedModel={setSelectedModel}
            currentModelObj={currentModelObj}
            parameters={parameters}
            setParameters={setParameters}
            onResetDefaults={handleResetDefaults}
            onRefreshModels={handleRefreshModels}
            isRefreshingModels={isRefreshingModels}
            // Vault
            apiKey={apiKey}
            setApiKey={setApiKey}
            onSaveKey={handleSaveKey}
            keyStatus={keyStatus}
            geminiApiKey={geminiApiKey}
            setGeminiApiKey={setGeminiApiKey}
            onSaveGeminiKey={handleSaveGeminiKey}
            geminiKeyStatus={geminiKeyStatus}
          />
        )}
      </AnimatePresence>

      {/* 4. Floating Toast Notification */}
      <AnimatePresence>
        {errorToast && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="fixed bottom-6 right-6 z-50 max-w-md w-full"
          >
            <div
              className={`p-4 rounded-2xl border shadow-editorial-hover dark:shadow-dark-editorial backdrop-blur-md flex items-start gap-3 ${
                errorToast.type === 'error'
                  ? 'bg-white dark:bg-[#1E1B18] border-terracotta/40 text-espresso dark:text-[#FAF7F2]'
                  : errorToast.type === 'warning'
                  ? 'bg-white dark:bg-[#1E1B18] border-ochre/40 text-espresso dark:text-[#FAF7F2]'
                  : 'bg-white dark:bg-[#1E1B18] border-sage/40 text-espresso dark:text-[#FAF7F2]'
              }`}
            >
              <div
                className={`p-2 rounded-xl flex-shrink-0 ${
                  errorToast.type === 'error'
                    ? 'bg-terracotta/10 text-terracotta'
                    : errorToast.type === 'warning'
                    ? 'bg-ochre/10 text-ochre'
                    : 'bg-sage/10 text-sage'
                }`}
              >
                {errorToast.type === 'error' ? (
                  <ShieldAlert className="w-5 h-5" />
                ) : (
                  <AlertCircle className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 overflow-hidden">
                <h5 className="font-serif text-sm font-semibold text-espresso dark:text-[#FAF7F2]">
                  {errorToast.title}
                </h5>
                <p className="text-xs text-stone dark:text-stone-light mt-0.5 font-sans leading-relaxed">
                  {errorToast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setErrorToast(null)}
                className="text-stone hover:text-espresso dark:hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
