/**
 * Context Window Management & Token Estimation Utilities for BRAIN
 * Zero WASM, zero external tokenizer dependencies.
 */

/**
 * Lightweight client-side token estimation: ~4 chars per token average.
 * Matches standard LLM heuristics and runs fast on every keystroke.
 */
export const estimateTokens = (text) => {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
};

/**
 * Cleanly format token counts for metrics display (e.g., 3.4k / 128k).
 */
export const formatTokens = (tokens) => {
  const num = Number(tokens) || 0;
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 10000) {
    return `${Math.round(num / 1000)}k`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `${num}`;
};

/**
 * Calculates current live context usage across all active parts.
 */
export function calculateContextUsage({
  systemPrompt = '',
  chatHistory = [],
  draftPrompt = '',
  modelContextWindow = 131072,
  contextBudget = 'max',
  maxCompletionTokens = 2048,
}) {
  const systemTokens = estimateTokens(systemPrompt);
  const draftTokens = estimateTokens(draftPrompt);

  let historyTokens = 0;
  let activeMessagesCount = 0;
  let pinnedTokens = 0;
  let mutedCount = 0;

  chatHistory.forEach((turn) => {
    if (turn.muted) {
      mutedCount++;
      return;
    }
    const userTok = turn.userTokens || estimateTokens(turn.userPrompt);
    const respTok = turn.responseTokens || (turn.telemetry?.completionTokens) || estimateTokens(turn.response);
    const turnTok = userTok + respTok;
    historyTokens += turnTok;
    activeMessagesCount += 2;
    if (turn.pinned) {
      pinnedTokens += turnTok;
    }
  });

  const usedTokens = systemTokens + historyTokens + draftTokens;
  const modelMax = Number(modelContextWindow) || 131072;
  const effectiveBudget = (contextBudget === 'max' || !contextBudget)
    ? modelMax
    : Math.min(Number(contextBudget), modelMax);

  const reservedCompletion = Number(maxCompletionTokens) || 2048;
  const availableInputSpace = Math.max(0, effectiveBudget - reservedCompletion);
  const remainingTokens = Math.max(0, effectiveBudget - usedTokens);
  const percentage = Math.min(100, Math.round((usedTokens / effectiveBudget) * 100));

  // Determine indicator color theme
  let statusColor = 'terracotta'; // < 75%
  let statusHex = '#E06D50';
  if (percentage >= 90) {
    statusColor = 'crimson';
    statusHex = '#EF4444';
  } else if (percentage >= 75) {
    statusColor = 'amber';
    statusHex = '#F59E0B';
  }

  return {
    systemTokens,
    historyTokens,
    draftTokens,
    pinnedTokens,
    usedTokens,
    modelMax,
    effectiveBudget,
    reservedCompletion,
    availableInputSpace,
    remainingTokens,
    percentage,
    statusColor,
    statusHex,
    activeMessagesCount,
    mutedCount,
  };
}

/**
 * Builds the sliding window payload for Groq chat completions.
 * Preserves System Persona, all Pinned turns, and the current User prompt.
 * Prunes unpinned unmuted turns FIFO from oldest to newest if budget is exceeded.
 */
export function buildSlidingWindowPayload({
  systemPrompt = '',
  chatHistory = [],
  newPrompt = '',
  newPromptPayload,
  contextBudget = 'max',
  maxCompletionTokens = 2048,
  modelContextWindow = 131072,
}) {
  const modelMax = Number(modelContextWindow) || 131072;
  const budget = (contextBudget === 'max' || !contextBudget)
    ? modelMax
    : Math.min(Number(contextBudget), modelMax);
  const reservedCompletion = Number(maxCompletionTokens) || 2048;
  const allowedInputTokens = Math.max(512, budget - reservedCompletion);

  const systemTokens = estimateTokens(systemPrompt);
  const currentPromptTokens = estimateTokens(newPrompt);

  // Filter out muted turns
  const activeTurns = chatHistory.filter((turn) => !turn.muted);

  // Identify pinned turns and non-pinned turns
  const pinnedTurns = [];
  const unpinnedTurns = [];

  activeTurns.forEach((turn) => {
    if (turn.pinned) {
      pinnedTurns.push(turn);
    } else {
      unpinnedTurns.push(turn);
    }
  });

  // Calculate tokens for pinned turns
  let pinnedTokens = 0;
  pinnedTurns.forEach((turn) => {
    const userTok = turn.userTokens || estimateTokens(turn.userPrompt);
    const respTok = turn.responseTokens || (turn.telemetry?.completionTokens) || estimateTokens(turn.response);
    pinnedTokens += (userTok + respTok);
  });

  let remainingSpaceForUnpinned = allowedInputTokens - (systemTokens + currentPromptTokens + pinnedTokens);

  // Take most recent unpinned turns from newest to oldest that fit
  const selectedUnpinnedIds = new Set();
  let omittedCount = 0;

  for (let i = unpinnedTurns.length - 1; i >= 0; i--) {
    const turn = unpinnedTurns[i];
    const userTok = turn.userTokens || estimateTokens(turn.userPrompt);
    const respTok = turn.responseTokens || (turn.telemetry?.completionTokens) || estimateTokens(turn.response);
    const turnTok = userTok + respTok;

    if (remainingSpaceForUnpinned >= turnTok) {
      selectedUnpinnedIds.add(turn.id);
      remainingSpaceForUnpinned -= turnTok;
    } else {
      omittedCount++;
    }
  }

  // Re-assemble in chronological order with natural conversational framing
  const messages = [];

  const effectiveSystem = (systemPrompt && systemPrompt.trim())
    ? systemPrompt.trim()
    : 'You are BRAIN, a fast, natural, and direct AI assistant. Keep responses short, concise, and conversational like a real text conversation. Avoid robotic preamble, filler, or essays unless detailed explanation is requested.';
  messages.push({ role: 'system', content: effectiveSystem });

  activeTurns.forEach((turn) => {
    // Include if pinned OR selected by sliding window
    if (turn.pinned || selectedUnpinnedIds.has(turn.id)) {
      if (turn.payloadContent || turn.userPrompt) {
        messages.push({ role: 'user', content: turn.payloadContent || turn.userPrompt });
      }
      if (turn.response) {
        messages.push({ role: 'assistant', content: turn.response });
      }
    }
  });

  const finalNewContent = newPromptPayload !== undefined ? newPromptPayload : (newPrompt && newPrompt.trim());
  if (finalNewContent) {
    messages.push({ role: 'user', content: finalNewContent });
  }

  return {
    messages,
    omittedCount,
    pinnedCount: pinnedTurns.length,
    allowedInputTokens,
  };
}

/**
 * One-click context compaction using Groq llama-3.1-8b-instant.
 * Summarizes active history into a high-density technical memory block.
 */
export async function compactConversationWithGroq({
  apiKey,
  chatHistory,
  systemPrompt,
  model = 'llama-3.3-70b-versatile',
}) {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Groq API Key required for context compaction.');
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

  const messages = [
    { role: 'system', content: compactionSystemPrompt },
    { role: 'user', content: `Summarize and compress this dialogue for context continuation:\n\n${transcript}` },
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
      temperature: 0.2,
      max_tokens: 1500,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Compaction failed with HTTP ${response.status}`);
  }

  const data = await response.json();
  const summary = data.choices?.[0]?.message?.content?.trim();

  if (!summary) {
    throw new Error('Groq returned empty context summary.');
  }

  return summary;
}
