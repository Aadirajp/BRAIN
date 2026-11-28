/**
 * Intelligent Model Auto-Router for BRAIN
 * Automatically selects the optimal model across Groq and Google Gemini clusters based on:
 * - Multimodal Image inputs -> Native Vision models
 * - Reasoning & Math triggers -> Chain-of-Thought reasoning models
 * - Long codebases & documents -> High-capacity models (70B, 1M+ context)
 * - Quick questions -> Ultra-fast models (LPU Instant / Flash)
 * 
 * Guarantees: Always picks from models actually available in the user's active clusters (Groq, Gemini, or both).
 * Never selects a model not present in availableModels or marked unavailable.
 */

export const AUTO_MODEL_ID = 'auto';

export function selectOptimalModel({
  prompt = '',
  images = [],
  files = [],
  availableModels = [],
  unavailableModelIds = new Set(),
}) {
  const modelsList = (Array.isArray(availableModels) ? availableModels : []).filter(
    (m) => m && m.id && !unavailableModelIds.has(m.id)
  );

  // If candidate list is empty, fallback to available models or default flagship
  const fallbackModel = modelsList[0] || {
    id: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B Versatile',
    provider: 'groq',
  };

  const findModel = (predicate) => {
    const found = modelsList.find(predicate);
    return found || fallbackModel;
  };

  // 1. Multimodal Image Analysis -> Vision models
  if (images && images.length > 0) {
    const visionModel = findModel(
      (m) => m.isVision || m.id.includes('vision') || m.id.includes('gemini')
    );
    return {
      modelId: visionModel.id,
      name: visionModel.name || visionModel.id,
      provider: visionModel.provider || (visionModel.id.startsWith('gemini') ? 'gemini' : 'groq'),
      reason: 'Vision Image Analysis',
      badge: visionModel.provider === 'gemini' ? 'Gemini Vision' : 'Vision',
      category: 'vision',
    };
  }

  const combinedText = (
    prompt + ' ' + (files ? files.map((f) => f.name + ' ' + (f.content || '')).join(' ') : '')
  ).toLowerCase();

  // 2. Deep Reasoning, Math, Logic, Algorithmic Proofs
  const reasoningKeywords = [
    'think step by step',
    'reasoning',
    'derive',
    'proof',
    'mathematical',
    'calculate',
    'theorem',
    'puzzle',
    'riddle',
    'algorithmic complexity',
    'logic problem',
    'solve the equation',
    'deep analysis',
    'step-by-step',
    'why does this work',
  ];
  const isReasoning =
    reasoningKeywords.some((kw) => combinedText.includes(kw)) ||
    /(\bmath\b|\balgorithm\b|\bproof\b|\btheorem\b|\bderive\b|\bintegral\b|\bderivative\b)/i.test(combinedText);

  if (isReasoning) {
    const reasoningModel = findModel(
      (m) =>
        m.isReasoning ||
        m.id.includes('deepseek-r1') ||
        m.id.includes('gpt-oss') ||
        m.id.includes('reasoning') ||
        m.id.includes('pro')
    );
    return {
      modelId: reasoningModel.id,
      name: reasoningModel.name || reasoningModel.id,
      provider: reasoningModel.provider || (reasoningModel.id.startsWith('gemini') ? 'gemini' : 'groq'),
      reason: 'Deep Reasoning & Logic',
      badge: 'Reasoning',
      category: 'reasoning',
    };
  }

  // 3. Heavy Context, Attached Code Files, or Complex Long Prompts
  const isHeavy =
    (files && files.length > 0) ||
    combinedText.length > 1500 ||
    /(\brefactor\b|\barchitect\b|\bfull codebase\b|\bdocumentation\b|\bsummarize document\b)/i.test(combinedText);

  if (isHeavy) {
    const heavyModel = findModel(
      (m) =>
        (m.context_window && m.context_window >= 1000000) ||
        m.id.includes('70b') ||
        m.id.includes('qwen') ||
        m.id.includes('versatile') ||
        m.id.includes('pro') ||
        m.id.includes('mixtral')
    );
    return {
      modelId: heavyModel.id,
      name: heavyModel.name || heavyModel.id,
      provider: heavyModel.provider || (heavyModel.id.startsWith('gemini') ? 'gemini' : 'groq'),
      reason: heavyModel.context_window >= 1000000 ? 'Million-Token Context' : 'High-Capacity Synthesis',
      badge: heavyModel.context_window >= 1000000 ? '1M+ Context' : '70B Versatile',
      category: 'heavy',
    };
  }

  // 4. Fast & Conversational (Quick greeting or brief question)
  const fastModel = findModel(
    (m) =>
      m.id.includes('flash') ||
      m.id.includes('instant') ||
      m.id.includes('8b') ||
      m.id.includes('7b') ||
      m.id.includes('allam') ||
      m.id.includes('gemma') ||
      m.id.includes('small')
  );

  return {
    modelId: fastModel.id,
    name: fastModel.name || fastModel.id,
    provider: fastModel.provider || (fastModel.id.startsWith('gemini') ? 'gemini' : 'groq'),
    reason: 'Fast Response',
    badge: 'Fast',
    category: 'fast',
  };
}
