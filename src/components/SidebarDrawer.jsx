import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Layers,
  SlidersHorizontal,
  Terminal,
  KeyRound,
  Sparkles,
  Wand2,
  CheckCircle2,
  CircleDashed,
  RotateCw,
  Brain,
  Code2,
  Eye,
  EyeOff,
  ExternalLink,
  FileSearch
} from 'lucide-react';

export default function SidebarDrawer({
  isOpen,
  activeTab,
  setActiveTab,
  onClose,
  // Analyzer props
  analysis,
  onRefineWithGroq,
  refinementData,
  isRefining,
  onApplyRefinedPrompt,
  // System props
  systemPrompt,
  setSystemPrompt,
  // Parameters props
  models,
  selectedModel,
  setSelectedModel,
  parameters,
  setParameters,
  onResetDefaults,
  onRefreshModels,
  isRefreshingModels,
  // Vault props
  apiKey,
  setApiKey,
  onSaveKey,
  keyStatus,
  geminiApiKey,
  setGeminiApiKey,
  onSaveGeminiKey,
  geminiKeyStatus,
}) {
  const [showKey, setShowKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [stopInput, setStopInput] = useState('');
  const [copiedRefined, setCopiedRefined] = useState(false);

  if (!isOpen) return null;

  const currentModelObj = models.find((m) => m.id === selectedModel);
  const isReasoningModel = Boolean(
    currentModelObj?.isReasoning ||
    selectedModel.includes('gpt-oss') ||
    selectedModel.includes('deepseek-r1') ||
    selectedModel.includes('reasoning')
  );

  const updateParam = (key, value) => {
    setParameters((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddStopSequence = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && stopInput.trim()) {
      e.preventDefault();
      const trimmed = stopInput.trim().replace(/,$/, '');
      if (trimmed && !parameters.stopSequences.includes(trimmed) && parameters.stopSequences.length < 4) {
        setParameters((prev) => ({
          ...prev,
          stopSequences: [...prev.stopSequences, trimmed],
        }));
      }
      setStopInput('');
    }
  };

  const removeStopSequence = (idx) => {
    setParameters((prev) => ({
      ...prev,
      stopSequences: prev.stopSequences.filter((_, i) => i !== idx),
    }));
  };

  const handleCopyRefined = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedRefined(true);
    setTimeout(() => setCopiedRefined(false), 2000);
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-espresso/40 dark:bg-black/60 z-40 backdrop-blur-xs transition-opacity"
      />

      {/* Slide-out Sidebar Drawer */}
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-[#FBF9F5] dark:bg-[#141210] border-l border-cream-400 dark:border-[#2E2A25] z-50 flex flex-col shadow-2xl text-espresso dark:text-[#FAF7F2]"
      >
        {/* Drawer Header with Navigation Tabs */}
        <div className="p-4 border-b border-cream-400/80 dark:border-[#2E2A25] bg-cream-50/90 dark:bg-[#181614]/95 flex items-center justify-between gap-2">
          
          {/* Navigation Pill Tabs */}
          <div className="flex items-center gap-1 p-1 bg-cream-200/90 dark:bg-[#23201C] border border-cream-400 dark:border-[#38342F] rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('analyzer')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg transition-all ${
                activeTab === 'analyzer'
                  ? 'bg-terracotta text-white font-semibold shadow-editorial-sm'
                  : 'text-[#78716C] dark:text-stone-light hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Analyzer</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('parameters')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg transition-all ${
                activeTab === 'parameters'
                  ? 'bg-terracotta text-white font-semibold shadow-editorial-sm'
                  : 'text-[#78716C] dark:text-stone-light hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Params</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('system')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg transition-all ${
                activeTab === 'system'
                  ? 'bg-terracotta text-white font-semibold shadow-editorial-sm'
                  : 'text-[#78716C] dark:text-stone-light hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>System</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('vault')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg transition-all ${
                activeTab === 'vault'
                  ? 'bg-terracotta text-white font-semibold shadow-editorial-sm'
                  : 'text-[#78716C] dark:text-stone-light hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Vault</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone dark:text-stone-light hover:text-espresso dark:hover:text-white hover:bg-cream-200 dark:hover:bg-[#282420] border border-cream-400/60 dark:border-[#38342F] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          
          {/* TAB 1: PROMPT ANALYZER */}
          {activeTab === 'analyzer' && (
            <div className="space-y-5">
              
              {/* Title & Paradigm */}
              <div className="bg-[#F4EFE6] dark:bg-[#1C1917] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-cream-400/70 dark:border-[#2D2924]">
                  <span className="text-xs font-mono uppercase tracking-wider text-stone dark:text-stone-light font-semibold">
                    Detected Paradigm
                  </span>
                  
                  {/* Dynamic Pill with layoutId */}
                  <div className="relative inline-flex items-center rounded-full p-0.5 bg-cream-200 dark:bg-[#25221F] border border-cream-400 dark:border-[#38342F]">
                    {['Zero-Shot', 'One-Shot', 'Few-Shot'].map((p) => {
                      const isActive = analysis?.paradigm === p;
                      return (
                        <div key={p} className="relative z-10">
                          {isActive && (
                            <motion.div
                              layoutId="active-paradigm-drawer"
                              className={`absolute inset-0 rounded-full shadow-editorial-sm ${
                                p === 'Zero-Shot'
                                  ? 'bg-[#78716C] dark:bg-stone-dark text-white'
                                  : p === 'One-Shot'
                                  ? 'bg-ochre text-white'
                                  : 'bg-sage text-white'
                              }`}
                              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                            />
                          )}
                          <span
                            className={`relative z-20 block px-2.5 py-0.5 text-[11px] font-mono transition-colors ${
                              isActive ? 'text-white font-medium' : 'text-stone dark:text-stone-light'
                            }`}
                          >
                            {p}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="text-xs text-espresso dark:text-[#FAF7F2] font-sans leading-relaxed">
                  {analysis?.description}
                </p>

                {/* Secondary Techniques */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-mono text-stone dark:text-stone-light uppercase mr-1">
                    Techniques:
                  </span>
                  {analysis?.techniques?.length > 0 ? (
                    analysis.techniques.map((tech) => (
                      <span
                        key={tech.id}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                          tech.id === 'cot'
                            ? 'bg-terracotta-faint dark:bg-terracotta/10 text-terracotta border-terracotta-border dark:border-terracotta/30'
                            : tech.id === 'structured'
                            ? 'bg-sage-faint dark:bg-sage/10 text-sage border-sage/30'
                            : 'bg-white dark:bg-[#282420] text-espresso dark:text-[#FAF7F2] border-cream-400 dark:border-[#38342F]'
                        }`}
                      >
                        {tech.label}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-stone-light dark:text-stone italic">
                      Direct prompt instructions
                    </span>
                  )}
                </div>
              </div>

              {/* Classification Evidence Breakdown */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-cream-300 dark:border-[#2D2924]">
                  <div className="flex items-center gap-1.5">
                    <FileSearch className="w-3.5 h-3.5 text-terracotta" />
                    <span className="text-xs font-mono uppercase tracking-wider text-stone dark:text-stone-light font-semibold">
                      Shot Evidence Breakdown
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-terracotta">
                    {analysis?.demonstrationCount || 0} Exemplars
                  </span>
                </div>

                <div className="space-y-2">
                  {analysis?.evidenceList?.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-cream-100 dark:bg-[#23201C] border border-cream-300 dark:border-[#332F2A] text-xs text-espresso dark:text-[#FAF7F2] font-mono leading-relaxed"
                    >
                      <span className="text-terracotta mr-1.5 font-bold">›</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-stone dark:text-stone-light font-sans">
                  BRAIN's heuristic classifier monitors input/output markers, numbered example headers, and arrow mappings as you edit.
                </p>
              </div>

              {/* Structural Anatomy Meter */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-cream-300 dark:border-[#2D2924]">
                  <span className="text-xs font-mono uppercase tracking-wider text-stone dark:text-stone-light font-semibold">
                    Structural Anatomy
                  </span>
                  <span className="text-xs font-mono text-terracotta font-semibold">
                    {analysis?.anatomyScore || 0} / 4 Pips
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {analysis?.anatomy?.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-2 rounded-xl border text-xs transition-colors ${
                        item.active
                          ? 'bg-cream-100 dark:bg-[#23201C] border-cream-400 dark:border-[#38342F] text-espresso dark:text-[#FAF7F2]'
                          : 'bg-transparent border-dashed border-cream-400/60 dark:border-[#38342F] text-stone-light dark:text-stone'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {item.active ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-sage" />
                        ) : (
                          <CircleDashed className="w-3.5 h-3.5 text-stone-light dark:text-stone" />
                        )}
                        <span className="font-mono text-[11px] font-semibold truncate">
                          {item.name}
                        </span>
                      </div>
                      <p className="text-[10px] text-stone dark:text-stone-light truncate font-sans">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Refine with Groq 8B */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4 text-terracotta" />
                    <span className="font-serif text-base text-espresso dark:text-[#FAF7F2] font-semibold">
                      Refine with Groq 8B
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isRefining}
                    onClick={onRefineWithGroq}
                    className="px-3 py-1 text-xs font-mono font-medium rounded-lg bg-terracotta text-white hover:bg-terracotta-hover transition-all active:scale-95 disabled:opacity-50 shadow-editorial-sm"
                  >
                    {isRefining ? 'Analyzing...' : 'Run Critique'}
                  </button>
                </div>

                {isRefining && (
                  <div className="py-4 text-center text-xs font-mono text-stone dark:text-stone-light flex items-center justify-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-terracotta animate-spin" />
                    <span>LPU stream analyzing prompt...</span>
                  </div>
                )}

                {refinementData && !isRefining && (
                  <div className="space-y-2 pt-2 border-t border-cream-300 dark:border-[#2D2924]">
                    <div className="text-xs text-espresso dark:text-[#FAF7F2] whitespace-pre-wrap font-sans leading-relaxed bg-cream-100 dark:bg-[#23201C] p-3 rounded-xl border border-cream-300 dark:border-[#332F2A] max-h-60 overflow-y-auto">
                      {refinementData}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyRefined(refinementData)}
                        className="px-2.5 py-1 text-xs font-mono rounded-lg bg-cream-200 dark:bg-[#282420] text-espresso dark:text-[#FAF7F2] border border-cream-400 dark:border-[#38342F] hover:bg-cream-300 dark:hover:bg-[#322D28]"
                      >
                        {copiedRefined ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={onApplyRefinedPrompt}
                        className="px-3 py-1 text-xs font-sans font-medium rounded-lg bg-terracotta text-white hover:bg-terracotta-hover shadow-editorial-sm"
                      >
                        Apply Rewritten Prompt
                      </button>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: PARAMETERS */}
          {activeTab === 'parameters' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-2 border-b border-cream-400/80 dark:border-[#2D2924]">
                <span className="text-xs font-mono uppercase tracking-wider text-stone dark:text-stone-light font-semibold">
                  Groq Hardware Sliders
                </span>
                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="text-xs font-mono text-stone hover:text-terracotta"
                >
                  Reset Defaults
                </button>
              </div>

              {/* Dynamic Reasoning Effort */}
              {isReasoningModel && (
                <div className="bg-terracotta/10 border border-terracotta/20 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-mono font-medium text-espresso dark:text-[#FAF7F2] flex items-center gap-1.5">
                      <Brain className="w-3.5 h-3.5 text-terracotta" />
                      <span>Reasoning Effort</span>
                    </label>
                    <span className="text-[11px] font-mono text-terracotta uppercase font-semibold">
                      {parameters.reasoningEffort}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1 p-1 bg-white dark:bg-[#181614] border border-cream-400 dark:border-[#38342F] rounded-xl">
                    {['none', 'low', 'medium', 'high'].map((effort) => (
                      <button
                        key={effort}
                        type="button"
                        onClick={() => updateParam('reasoningEffort', effort)}
                        className={`py-1 text-[11px] font-mono rounded-lg capitalize transition-all ${
                          parameters.reasoningEffort === effort
                            ? 'bg-terracotta text-white font-semibold shadow-editorial-sm'
                            : 'text-[#78716C] hover:text-[#1C1917] dark:hover:text-white'
                        }`}
                      >
                        {effort}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Temperature */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-medium text-espresso dark:text-[#FAF7F2]">
                    Temperature
                  </label>
                  <span className="px-2 py-0.5 rounded bg-cream-200 dark:bg-[#282420] border border-cream-400 dark:border-[#38342F] text-xs font-mono font-semibold text-terracotta">
                    {Number(parameters.temperature).toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={parameters.temperature}
                  onChange={(e) => updateParam('temperature', parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] font-mono text-stone">
                  <span>0.0 (Strict)</span>
                  <span>1.0</span>
                  <span>2.0 (Creative)</span>
                </div>
              </div>

              {/* Max Tokens */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-medium text-espresso dark:text-[#FAF7F2]">
                    Max Completion Tokens
                  </label>
                  <span className="px-2 py-0.5 rounded bg-cream-200 dark:bg-[#282420] border border-cream-400 dark:border-[#38342F] text-xs font-mono font-semibold text-espresso dark:text-[#FAF7F2]">
                    {parameters.maxCompletionTokens}
                  </span>
                </div>
                <input
                  type="range"
                  min="64"
                  max="8192"
                  step="64"
                  value={parameters.maxCompletionTokens}
                  onChange={(e) => updateParam('maxCompletionTokens', parseInt(e.target.value, 10))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] font-mono text-stone">
                  <span>64</span>
                  <span>4096</span>
                  <span>8192</span>
                </div>
              </div>

              {/* Context Window Budget Slider & Selector */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-mono font-medium text-espresso dark:text-[#FAF7F2]">
                      Context Window Budget
                    </label>
                    <div className="text-[10px] font-mono text-stone">
                      Model Max: {currentModelObj?.context || '128k'} ({currentModelObj?.context_window || 131072} tokens)
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-cream-200 dark:bg-[#282420] border border-cream-400 dark:border-[#38342F] text-xs font-mono font-semibold text-terracotta">
                    {parameters.contextBudget === 'max' || !parameters.contextBudget
                      ? `Max (${currentModelObj?.context || '128k'})`
                      : `${Math.round(parameters.contextBudget / 1024)}k`}
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-1 bg-[#141210] p-1 rounded-xl border border-[#2D2924]">
                  {[
                    { label: '4k', val: 4096 },
                    { label: '8k', val: 8192 },
                    { label: '16k', val: 16384 },
                    { label: '32k', val: 32768 },
                    { label: '64k', val: 65536 },
                    { label: 'Max', val: 'max' },
                  ].map((b) => {
                    const isSelected =
                      parameters.contextBudget === b.val ||
                      (b.val === 'max' && (!parameters.contextBudget || parameters.contextBudget === 'max'));
                    return (
                      <button
                        key={b.label}
                        type="button"
                        onClick={() => updateParam('contextBudget', b.val)}
                        className={`py-1 text-[11px] font-mono rounded-lg transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-terracotta text-white font-semibold shadow-editorial-sm'
                            : 'text-stone-light hover:text-white hover:bg-[#24201D]'
                        }`}
                      >
                        {b.label}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[10px] font-mono text-stone-muted dark:text-[#8C847A] leading-relaxed">
                  Sliding FIFO window trims older unpinned turns when active tokens exceed budget minus reserved completion tokens. Pinned messages are always retained.
                </p>
              </div>

              {/* Top P */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-medium text-espresso dark:text-[#FAF7F2]">
                    Top P (Nucleus Sampling)
                  </label>
                  <span className="px-2 py-0.5 rounded bg-cream-200 dark:bg-[#282420] border border-cream-400 dark:border-[#38342F] text-xs font-mono font-semibold text-espresso dark:text-[#FAF7F2]">
                    {Number(parameters.topP).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={parameters.topP}
                  onChange={(e) => updateParam('topP', parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] font-mono text-stone">
                  <span>0.0</span>
                  <span>0.5</span>
                  <span>1.0</span>
                </div>
              </div>

              {/* Stop Sequences */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-2">
                <label className="text-xs font-mono font-medium text-espresso dark:text-[#FAF7F2]">
                  Stop Sequences ({parameters.stopSequences.length}/4)
                </label>
                <div className="bg-cream-100 dark:bg-[#201D1A] border border-cream-400 dark:border-[#38342F] rounded-xl p-2 min-h-[42px] flex flex-wrap gap-1.5 items-center">
                  {parameters.stopSequences.map((seq, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cream-300 dark:bg-[#2A2622] text-espresso dark:text-[#FAF7F2] text-xs font-mono"
                    >
                      <span>{seq}</span>
                      <button
                        type="button"
                        onClick={() => removeStopSequence(idx)}
                        className="text-stone hover:text-terracotta"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {parameters.stopSequences.length < 4 && (
                    <input
                      type="text"
                      value={stopInput}
                      onChange={(e) => setStopInput(e.target.value)}
                      onKeyDown={handleAddStopSequence}
                      placeholder={parameters.stopSequences.length === 0 ? 'Enter delimiter' : '+ add'}
                      className="flex-1 min-w-[80px] text-xs font-mono bg-transparent text-espresso dark:text-[#FAF7F2] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              {/* JSON Mode Toggle */}
              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-3.5 shadow-editorial-sm flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-terracotta" />
                  <div>
                    <div className="text-xs font-mono font-semibold text-espresso dark:text-[#FAF7F2]">
                      JSON Object Mode
                    </div>
                    <div className="text-[10px] text-stone dark:text-stone-light">
                      response_format: json_object
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateParam('jsonMode', !parameters.jsonMode)}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                    parameters.jsonMode ? 'bg-terracotta' : 'bg-cream-400 dark:bg-[#38342F]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform ${
                      parameters.jsonMode ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

            </div>
          )}

          {/* TAB 3: SYSTEM PERSONA */}
          {activeTab === 'system' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-cream-400/80 dark:border-[#2D2924]">
                <span className="text-xs font-mono uppercase tracking-wider text-stone dark:text-stone-light font-semibold">
                  System Persona & Rules
                </span>
                <span className="text-[10px] font-mono text-stone">
                  {systemPrompt.length} chars
                </span>
              </div>

              <div className="bg-white dark:bg-[#1A1815] border border-cream-400 dark:border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-3">
                <p className="text-xs text-stone dark:text-stone-light font-sans leading-relaxed">
                  Directs the global tone, behavioral framing, and constraints across all prompt executions.
                </p>

                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="Define role framing, behavioral boundaries, or persona (e.g. 'You are an expert compiler engineer...')."
                  rows={8}
                  className="w-full bg-cream-50 dark:bg-[#201D1A] border border-cream-400 dark:border-[#38342F] rounded-xl p-3 text-xs font-mono text-espresso dark:text-[#FAF7F2] leading-relaxed focus:outline-none focus:border-terracotta resize-y"
                />

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setSystemPrompt('')}
                    className="text-xs font-mono text-stone hover:text-terracotta"
                  >
                    Clear Persona
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: API VAULT */}
          {activeTab === 'vault' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#2D2924]">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-stone-light font-semibold">
                    Multi-Provider API Vault
                  </span>
                  <p className="text-[11px] text-stone">
                    Use Groq, Gemini, or both together seamlessly.
                  </p>
                </div>
              </div>

              {/* 1. GROQ API KEY */}
              <div className="bg-[#1A1815] border border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-medium text-[#FAF7F2] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                    Groq API Key (LPU Ultra-Fast)
                  </label>
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        keyStatus === 'connected'
                          ? 'bg-sage'
                          : keyStatus === 'invalid'
                          ? 'bg-terracotta'
                          : 'bg-stone-light'
                      }`}
                    />
                    <span className="capitalize text-[11px] text-stone-light">{keyStatus}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 bg-[#201D1A] border border-[#38342F] rounded-xl p-1.5 focus-within:border-terracotta">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="gsk_..."
                    className="flex-1 px-2 py-1 text-xs font-mono bg-transparent text-[#FAF7F2] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="p-1.5 text-stone hover:text-white rounded-lg hover:bg-[#282420]"
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-terracotta hover:underline"
                  >
                    <span>Get Free Groq Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    onClick={onSaveKey}
                    className="px-3.5 py-1.5 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white text-xs font-sans font-medium shadow-editorial-sm active:scale-95"
                  >
                    Save & Test Groq
                  </button>
                </div>
              </div>

              {/* 2. GOOGLE GEMINI API KEY */}
              <div className="bg-[#1A1815] border border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-medium text-[#FAF7F2] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
                    Google Gemini API Key (Multimodal & 2M Context)
                  </label>
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        geminiKeyStatus === 'connected'
                          ? 'bg-sage'
                          : geminiKeyStatus === 'invalid'
                          ? 'bg-terracotta'
                          : 'bg-stone-light'
                      }`}
                    />
                    <span className="capitalize text-[11px] text-stone-light">{geminiKeyStatus}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 bg-[#201D1A] border border-[#38342F] rounded-xl p-1.5 focus-within:border-sky-500">
                  <input
                    type={showGeminiKey ? 'text' : 'password'}
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="flex-1 px-2 py-1 text-xs font-mono bg-transparent text-[#FAF7F2] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowGeminiKey(!showGeminiKey)}
                    className="p-1.5 text-stone hover:text-white rounded-lg hover:bg-[#282420]"
                  >
                    {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-400 hover:underline"
                  >
                    <span>Get Free Gemini Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    onClick={onSaveGeminiKey}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-sans font-medium shadow-editorial-sm active:scale-95"
                  >
                    Save & Test Gemini
                  </button>
                </div>
              </div>

              {/* 3. SYNC ACTIVE MODELS */}
              <div className="bg-[#1C1917] border border-[#332F2A] rounded-2xl p-4 shadow-editorial-sm flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs font-semibold text-[#FAF7F2]">
                    Cluster Sync
                  </div>
                  <div className="text-[11px] text-stone-light mt-0.5 flex items-center gap-2">
                    <span className="text-amber-400 font-mono">
                      {models.filter((m) => m.provider === 'groq').length} Groq
                    </span>
                    <span>•</span>
                    <span className="text-sky-400 font-mono">
                      {models.filter((m) => m.provider === 'gemini').length} Gemini
                    </span>
                    <span>•</span>
                    <span>{models.length} Total</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onRefreshModels}
                  disabled={isRefreshingModels}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#282420] border border-[#38342F] text-xs font-mono text-[#FAF7F2] hover:bg-[#322D28] transition-all disabled:opacity-50"
                >
                  <RotateCw
                    className={`w-3.5 h-3.5 ${isRefreshingModels ? 'animate-spin text-terracotta' : ''}`}
                  />
                  <span>Sync All</span>
                </button>
              </div>

              {/* 4. FLEXIBILITY CALLOUT */}
              <div className="p-3 bg-[#151311] border border-[#2D2924] rounded-xl text-[11px] text-stone space-y-1">
                <span className="font-mono font-medium text-stone-light block">Single-Key or Dual-Key Support:</span>
                <p>
                  You only need <strong>one key</strong> to use BRAIN. If you provide both keys, AUTO mode intelligently routes between Groq's sub-second speed and Gemini's deep 2M-token multimodal context.
                </p>
              </div>

            </div>
          )}

        </div>
      </motion.aside>
    </>
  );
}
