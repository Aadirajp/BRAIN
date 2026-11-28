/**
 * Google Gemini REST API Client (zero SDK wrapper, pure fetch + SSE parser)
 * Endpoints:
 * - GET  https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}
 * - POST https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}
 */

export const DEFAULT_GEMINI_MODELS = [
  { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', provider: 'gemini', context: '1M', context_window: 1048576, isReasoning: false, isVision: true },
  { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', provider: 'gemini', context: '1M', context_window: 1048576, isReasoning: false, isVision: true },
  { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'gemini', context: '2M', context_window: 2097152, isReasoning: true, isVision: true },
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'gemini', context: '1M', context_window: 1048576, isReasoning: true, isVision: true },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'gemini', context: '2M', context_window: 2097152, isReasoning: true, isVision: true },
];

/**
 * Fetch available Gemini chat/content models using API key
 */
export async function fetchGeminiModels(apiKey) {
  if (!apiKey || apiKey.trim() === '') {
    return DEFAULT_GEMINI_MODELS;
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey.trim())}`
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error?.message || `Gemini HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data = await response.json();
  const rawList = Array.isArray(data.models) ? data.models : [];

  const chatModels = rawList.filter((m) => {
    const name = (m.name || '').toLowerCase();
    const methods = m.supportedGenerationMethods || [];
    return (
      methods.includes('generateContent') &&
      !name.includes('embedding') &&
      !name.includes('aqa') &&
      !name.includes('imagen') &&
      !name.includes('text-embedding') &&
      !name.includes('gemini-1.0') &&
      !name.includes('gemini-pro-vision')
    );
  });

  if (chatModels.length === 0) {
    return DEFAULT_GEMINI_MODELS;
  }

  return chatModels.map((m) => {
    const cleanId = m.name.replace(/^models\//, '');
    const isReasoning = cleanId.includes('pro') || cleanId.includes('thinking') || cleanId.includes('2.5');
    const inputTokens = m.inputTokenLimit || 1048576;
    const contextLabel =
      inputTokens >= 1000000
        ? `${Math.round(inputTokens / 1000000)}M`
        : `${Math.round(inputTokens / 1000)}k`;

    return {
      id: cleanId,
      name: m.displayName || cleanId,
      provider: 'gemini',
      context: contextLabel,
      context_window: inputTokens,
      isReasoning,
      isVision: true,
    };
  });
}

/**
 * Convert standard OpenAI-style messages array to Gemini contents format
 */
function convertMessagesToGeminiContents(messages) {
  const contents = [];

  for (const msg of messages) {
    if (!msg || !msg.role) continue;
    if (msg.role === 'system') continue; // Handled separately in systemInstruction

    const role = msg.role === 'assistant' ? 'model' : 'user';
    const parts = [];

    if (typeof msg.content === 'string') {
      if (msg.content.trim()) {
        parts.push({ text: msg.content });
      }
    } else if (Array.isArray(msg.content)) {
      for (const item of msg.content) {
        if (item.type === 'text' && item.text) {
          parts.push({ text: item.text });
        } else if (item.type === 'image_url' && item.image_url?.url) {
          const url = item.image_url.url;
          const match = url.match(/^data:([^;]+);base64,(.+)$/);
          if (match) {
            parts.push({
              inline_data: {
                mime_type: match[1],
                data: match[2],
              },
            });
          }
        }
      }
    }

    if (parts.length > 0) {
      // Merge consecutive same-role messages if needed
      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts.push(...parts);
      } else {
        contents.push({ role, parts });
      }
    }
  }

  // Gemini requires the first turn to have role 'user'
  if (contents.length > 0 && contents[0].role === 'model') {
    contents.unshift({ role: 'user', parts: [{ text: 'Hello' }] });
  }

  return contents;
}

/**
 * Stream Gemini Chat completions via REST SSE
 */
export async function streamGeminiChat({
  apiKey,
  model = 'gemini-2.5-flash',
  messages = [],
  systemPrompt = '',
  temperature = 0.7,
  maxCompletionTokens = 4096,
  topP = 0.95,
  onChunk,
  onReasoning,
  onUsage,
  signal,
}) {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Google Gemini API Key is required.');
  }

  const startTime = performance.now();
  let firstTokenTime = null;
  let receivedTokensCount = 0;

  // Clean model ID: remove 'models/' prefix if present
  const targetModel = model.replace(/^models\//, '');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    targetModel
  )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey.trim())}`;

  // Extract system prompt from messages if not provided
  let effectiveSystemPrompt = systemPrompt || '';
  const nonSystemMessages = [];
  for (const m of messages) {
    if (m.role === 'system') {
      if (!effectiveSystemPrompt) effectiveSystemPrompt = m.content || '';
    } else {
      nonSystemMessages.push(m);
    }
  }

  const contents = convertMessagesToGeminiContents(nonSystemMessages);
  if (contents.length === 0) {
    throw new Error('No user content provided for Gemini inference.');
  }

  const payload = {
    contents,
    generationConfig: {
      temperature: Number(temperature),
      maxOutputTokens: Number(maxCompletionTokens) || 4096,
      topP: Number(topP) || 0.95,
    },
  };

  if (effectiveSystemPrompt.trim()) {
    payload.systemInstruction = {
      parts: [{ text: effectiveSystemPrompt.trim() }],
    };
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') return;
    throw new Error(`Gemini connection error: ${err.message}`);
  }

  if (!response.ok) {
    let errorDetails = `Gemini API Error (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) {
        errorDetails = errJson.error.message;
      }
    } catch {
      errorDetails = `HTTP ${response.status}: ${response.statusText}`;
    }

    if (response.status === 400 && errorDetails.includes('API_KEY_INVALID')) {
      errorDetails = 'Invalid Google Gemini API Key. Please verify your key in Google AI Studio.';
    } else if (response.status === 429) {
      errorDetails = 'Gemini rate limit exceeded. Please wait a few seconds and try again.';
    }

    throw new Error(errorDetails);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  let finalUsage = null;
  let accumulatedContent = '';
  let accumulatedReasoning = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;

        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);

            // Usage metadata
            if (parsed.usageMetadata) {
              finalUsage = {
                prompt_tokens: parsed.usageMetadata.promptTokenCount,
                completion_tokens: parsed.usageMetadata.candidatesTokenCount,
                total_tokens: parsed.usageMetadata.totalTokenCount,
              };
            }

            const candidate = parsed.candidates?.[0];
            const parts = candidate?.content?.parts || [];

            for (const part of parts) {
              if (firstTokenTime === null && part.text) {
                firstTokenTime = performance.now() - startTime;
              }

              // Check if part represents reasoning trace
              if (part.thought) {
                accumulatedReasoning += part.text;
                if (onReasoning) {
                  onReasoning(part.text, accumulatedReasoning);
                }
              } else if (part.text) {
                receivedTokensCount++;
                accumulatedContent += part.text;
                if (onChunk) {
                  onChunk(part.text, accumulatedContent);
                }
              }
            }
          } catch {
            // Ignore malformed streaming chunk
          }
        }
      }
    }
  } catch (streamErr) {
    if (streamErr.name === 'AbortError') {
      // User cancelled
    } else {
      throw streamErr;
    }
  }

  const totalTime = performance.now() - startTime;
  const promptTokens = finalUsage?.prompt_tokens ?? Math.ceil(JSON.stringify(messages).length / 4);
  const completionTokens = finalUsage?.completion_tokens ?? receivedTokensCount;
  const totalTokens = finalUsage?.total_tokens ?? promptTokens + completionTokens;

  let speedTokPerSec = 0;
  if (totalTime > 0 && completionTokens > 0) {
    speedTokPerSec = Math.round((completionTokens / totalTime) * 1000);
  }

  if (onUsage) {
    onUsage({
      promptTokens,
      completionTokens,
      totalTokens,
      speedTokPerSec,
      totalTimeMs: Math.round(totalTime),
      ttftMs: Math.round(firstTokenTime || totalTime),
      provider: 'gemini',
    });
  }

  return {
    content: accumulatedContent,
    reasoning: accumulatedReasoning,
    telemetry: {
      promptTokens,
      completionTokens,
      totalTokens,
      speedTokPerSec,
      totalTimeMs: Math.round(totalTime),
      ttftMs: Math.round(firstTokenTime || totalTime),
      provider: 'gemini',
    },
  };
}

/**
 * Compact conversation using Google Gemini
 */
export async function compactWithGemini({
  apiKey,
  chatHistory,
  systemPrompt,
  model = 'gemini-2.5-flash',
}) {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Google Gemini API Key required for context compaction.');
  }

  const activeTurns = chatHistory.filter((t) => !t.muted && (t.userPrompt || t.response));
  if (activeTurns.length === 0) {
    throw new Error('No active conversation history to compact.');
  }

  const transcript = activeTurns
    .map((turn, i) => {
      const userText = turn.userPrompt ? `[User #${i + 1}]: ${turn.userPrompt}` : '';
      const assistantText = turn.response ? `[Assistant #${i + 1}]: ${turn.response.slice(0, 1500)}` : '';
      return `${userText}\n${assistantText}`.trim();
    })
    .join('\n\n---\n\n');

  const compactionSystemPrompt = `You are a high-density LLM Context Compressor.
Analyze this multi-turn dialogue and generate a concise, high-density technical summary memory block.
Structure:
1. Core Objective & Requirements
2. Technical Decisions & Code Specifications (preserve exact variable names, libraries, constraints)
3. Current Progress & Open Questions

Be extremely compact, factual, and eliminate pleasantries.`;

  const targetModel = model.replace(/^models\//, '');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    targetModel
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `Summarize and compress this dialogue for context continuation:\n\n${transcript}` }],
        },
      ],
      systemInstruction: {
        parts: [{ text: compactionSystemPrompt }],
      },
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1500,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Gemini compaction failed with HTTP ${response.status}`);
  }

  const data = await response.json();
  const summary = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!summary) throw new Error('Gemini returned empty context summary.');
  return summary;
}

/**
 * Editorial prompt refinement using Google Gemini
 */
export async function refinePromptWithGemini({
  apiKey,
  prompt,
  currentParadigm,
  model = 'gemini-2.5-flash',
}) {
  if (!apiKey) throw new Error('Google Gemini API Key required for prompt refinement.');

  const systemInstruction = `You are an elite LLM Prompt Engineer at an editorial research lab.
Analyze the user's prompt (currently classified as "${currentParadigm}").
Provide an editorial critique and an upgraded prompt template.

Strictly format your reply in 3 clean markdown sections:
### 1. Architectural Critique (3 bullet points on clarity, delimiters, constraints)
### 2. Upgraded Prompt (A production-ready rewritten version enclosed in a triple backtick block)
### 3. Recommended Techniques (E.g. Few-shot pairs, JSON output schema, chain-of-thought instructions)`;

  const targetModel = model.replace(/^models\//, '');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    targetModel
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `Here is the current prompt:\n\n${prompt}` }],
        },
      ],
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1200,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Gemini refinement error ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No refinement generated.';
}
