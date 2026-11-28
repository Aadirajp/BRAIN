/**
 * Groq REST API Client (zero SDK wrapper, pure fetch + SSE parser)
 * Endpoints:
 * - GET  https://api.groq.com/openai/v1/models
 * - POST https://api.groq.com/openai/v1/chat/completions
 */

export const DEFAULT_MODELS = [
  { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile', provider: 'groq', context: '128k', context_window: 131072, isReasoning: false, isVision: false },
  { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant (Ultra-fast)', provider: 'groq', context: '128k', context_window: 131072, isReasoning: false, isVision: false },
  { id: 'llama-3.2-11b-vision-preview', name: 'Llama 3.2 11B Vision', provider: 'groq', context: '128k', context_window: 131072, isReasoning: false, isVision: true },
  { id: 'llama-3.2-90b-vision-preview', name: 'Llama 3.2 90B Vision', provider: 'groq', context: '128k', context_window: 131072, isReasoning: false, isVision: true },
  { id: 'openai/gpt-oss-120b', name: 'GPT-OSS 120B (Reasoning)', provider: 'groq', context: '128k', context_window: 131072, isReasoning: true, isVision: false },
  { id: 'openai/gpt-oss-20b', name: 'GPT-OSS 20B (Reasoning)', provider: 'groq', context: '128k', context_window: 131072, isReasoning: true, isVision: false },
  { id: 'deepseek-r1-distill-llama-70b', name: 'DeepSeek R1 Distill 70B', provider: 'groq', context: '128k', context_window: 131072, isReasoning: true, isVision: false },
  { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B 32k', provider: 'groq', context: '32k', context_window: 32768, isReasoning: false, isVision: false },
  { id: 'gemma2-9b-it', name: 'Gemma 2 9B IT', provider: 'groq', context: '8k', context_window: 8192, isReasoning: false, isVision: false },
];

/**
 * Fetch active Groq chat models, filtering audio & non-chat
 */
export async function fetchGroqModels(apiKey) {
  if (!apiKey || apiKey.trim() === '') {
    return DEFAULT_MODELS;
  }

  const response = await fetch('https://api.groq.com/openai/v1/models', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error?.message || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(message);
  }

  const data = await response.json();
  const rawList = Array.isArray(data.data) ? data.data : [];

  // Filter out audio, speech, embedding, or non-chat models
  const chatModels = rawList.filter((m) => {
    const id = m.id.toLowerCase();
    return (
      !id.includes('whisper') &&
      !id.includes('orpheus') &&
      !id.includes('canopylabs') &&
      !id.includes('tts') &&
      !id.includes('audio') &&
      !id.includes('embedding') &&
      !id.includes('guard') &&
      !id.includes('safeguard')
    );
  });

  if (chatModels.length === 0) {
    return DEFAULT_MODELS;
  }

  return chatModels.map((m) => {
    const isReasoning = m.id.includes('gpt-oss') || m.id.includes('deepseek-r1') || m.id.includes('reasoning');
    const isVision = m.id.includes('vision');
    const context_window = Number(m.context_window) || 131072;
    return {
      id: m.id,
      name: m.id,
      provider: 'groq',
      context: m.context_window ? `${Math.round(m.context_window / 1024)}k` : '128k',
      context_window,
      isReasoning,
      isVision,
      owned_by: m.owned_by,
    };
  });
}

/**
 * Streams chat completions directly from Groq SSE endpoint
 */
export async function streamGroqChat({
  apiKey,
  model,
  messages,
  temperature = 0.7,
  maxCompletionTokens = 2048,
  topP = 1.0,
  reasoningEffort = null,
  stopSequences = [],
  jsonMode = false,
  onChunk,
  onReasoning,
  onUsage,
  onError,
  signal,
}) {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Please provide a valid Groq API key (starts with gsk_...)');
  }

  const startTime = performance.now();
  let firstTokenTime = null;
  let receivedTokensCount = 0;

  const payload = {
    model: model || 'llama-3.3-70b-versatile',
    messages: messages.filter((m) => {
      if (!m || m.content === undefined || m.content === null) return false;
      if (typeof m.content === 'string') return m.content.trim() !== '';
      if (Array.isArray(m.content)) return m.content.length > 0;
      return true;
    }),
    temperature: Number(temperature),
    max_tokens: Number(maxCompletionTokens),
    top_p: Number(topP),
    stream: true,
    stream_options: { include_usage: true },
  };

  if (stopSequences && stopSequences.length > 0) {
    payload.stop = stopSequences;
  }

  if (jsonMode) {
    payload.response_format = { type: 'json_object' };
  }

  // Only include reasoning_effort for known reasoning models that accept it (e.g., openai/gpt-oss, deepseek-r1)
  const isReasoningCapable =
    model &&
    (model.includes('gpt-oss') ||
     model.includes('deepseek-r1') ||
     model.includes('reasoning'));

  if (isReasoningCapable && reasoningEffort && reasoningEffort !== 'none') {
    payload.reasoning_effort = reasoningEffort;
  }

  let response;
  try {
    response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      return;
    }
    throw new Error(`Connection error: ${err.message}`);
  }

  if (!response.ok) {
    let errorDetails = `Groq API Error (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) {
        errorDetails = errJson.error.message;
      }
    } catch {
      errorDetails = `HTTP ${response.status}: ${response.statusText}`;
    }

    // Auto-retry without reasoning_effort if Groq rejects it
    if (payload.reasoning_effort && errorDetails.toLowerCase().includes('reasoning_effort')) {
      delete payload.reasoning_effort;
      try {
        response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal,
        });

        if (!response.ok) {
          let retryErr = `Groq API Error (${response.status})`;
          try {
            const errJson = await response.json();
            if (errJson?.error?.message) retryErr = errJson.error.message;
          } catch {
            retryErr = `HTTP ${response.status}: ${response.statusText}`;
          }
          throw new Error(retryErr);
        }
      } catch (retryErr) {
        if (retryErr.name === 'AbortError') return;
        throw retryErr;
      }
    } else {
      if (response.status === 401) {
        errorDetails = 'Invalid Groq API Key. Please verify your credentials at console.groq.com/keys.';
      } else if (response.status === 429) {
        errorDetails = 'Rate limit exceeded on Groq LPU. Wait a few moments or switch to a smaller model.';
      }
      throw new Error(errorDetails);
    }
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
          if (jsonStr === '[DONE]') {
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);

            // Check for usage payload (often arrives at end of stream)
            if (parsed.usage) {
              finalUsage = parsed.usage;
            }

            // Check for x_groq custom telemetry
            if (parsed.x_groq?.usage) {
              finalUsage = { ...finalUsage, ...parsed.x_groq.usage };
            }

            const choice = parsed.choices?.[0];
            if (choice) {
              const delta = choice.delta;
              if (delta) {
                // Record Time To First Token (TTFT)
                if (firstTokenTime === null && (delta.content || delta.reasoning)) {
                  firstTokenTime = performance.now() - startTime;
                }

                // Handle reasoning traces (e.g., openai/gpt-oss-120b, DeepSeek R1)
                if (delta.reasoning) {
                  accumulatedReasoning += delta.reasoning;
                  if (onReasoning) {
                    onReasoning(delta.reasoning, accumulatedReasoning);
                  }
                }

                // Handle primary response content
                if (delta.content) {
                  receivedTokensCount++;
                  accumulatedContent += delta.content;
                  if (onChunk) {
                    onChunk(delta.content, accumulatedContent);
                  }
                }
              }
            }
          } catch {
            // Ignore malformed streaming line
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
  const totalTokens = finalUsage?.total_tokens ?? (promptTokens + completionTokens);

  // Speed calculation: tok/s
  let speedTokPerSec = 0;
  if (finalUsage?.completion_time && finalUsage.completion_time > 0) {
    speedTokPerSec = Math.round(completionTokens / finalUsage.completion_time);
  } else if (totalTime > 0 && completionTokens > 0) {
    const streamSecs = (totalTime - (firstTokenTime || 0)) / 1000;
    speedTokPerSec = streamSecs > 0 ? Math.round(completionTokens / streamSecs) : Math.round((completionTokens / totalTime) * 1000);
  }

  const telemetry = {
    ttftMs: firstTokenTime ? Math.round(firstTokenTime) : 0,
    totalTimeMs: Math.round(totalTime),
    speedTokPerSec: speedTokPerSec || 0,
    promptTokens,
    completionTokens,
    totalTokens,
    model: payload.model,
    queueTimeMs: finalUsage?.queue_time ? Math.round(finalUsage.queue_time * 1000) : null,
  };

  if (onUsage) {
    onUsage(telemetry);
  }

  return {
    content: accumulatedContent,
    reasoning: accumulatedReasoning,
    telemetry,
  };
}

/**
 * Refine prompt with Groq (editorial critique + upgrade)
 */
export async function refinePromptWithGroq({ apiKey, prompt, currentParadigm, model = 'llama-3.3-70b-versatile' }) {
  if (!apiKey) throw new Error('API Key required for prompt refinement.');

  const systemInstruction = `You are an elite LLM Prompt Engineer at an editorial research lab.
Analyze the user's prompt (currently classified as "${currentParadigm}").
Provide an editorial critique and an upgraded prompt template.

Strictly format your reply in 3 clean markdown sections:
### 1. Architectural Critique (3 bullet points on clarity, delimiters, constraints)
### 2. Upgraded Prompt (A production-ready rewritten version enclosed in a triple backtick block)
### 3. Recommended Techniques (E.g. Few-shot pairs, JSON output schema, chain-of-thought instructions)`;

  const messages = [
    { role: 'system', content: systemInstruction },
    { role: 'user', content: `Here is the current prompt:\n\n${prompt}` },
  ];

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.3,
      max_tokens: 1200,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Refine error ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'No refinement generated.';
}
