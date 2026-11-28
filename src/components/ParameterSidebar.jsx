import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sliders,
  RotateCw,
  Cpu,
  Brain,
  Hash,
  X,
  Plus,
  RefreshCw,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
  Code2
} from 'lucide-react';

export default function ParameterSidebar({
  models,
  selectedModel,
  setSelectedModel,
  onRefreshModels,
  isRefreshingModels,
  parameters,
  setParameters,
  onResetDefaults,
}) {
  const [stopInput, setStopInput] = useState('');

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

  const removeStopSequence = (indexToRemove) => {
    setParameters((prev) => ({
      ...prev,
      stopSequences: prev.stopSequences.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  return (
    <div className="bg-[#F4EFE6] border border-cream-400 rounded-2xl p-4 sm:p-5 shadow-editorial space-y-5">
      {/* Header & Reset Button */}
      <div className="flex items-center justify-between pb-3 border-b border-cream-400/80">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-cream-300 text-terracotta">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif text-base text-espresso leading-tight">
              LPU Parameter Rail
            </h3>
            <p className="text-[11px] font-mono text-stone uppercase tracking-wider">
              Groq Hardware Controls
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="text-[11px] font-mono text-stone hover:text-terracotta transition-colors px-2 py-1 rounded hover:bg-cream-200"
        >
          Reset Defaults
        </button>
      </div>

      {/* Model Selector with Live Sync */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono font-medium text-espresso flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-stone" />
            <span>Groq Engine</span>
          </label>
          <button
            type="button"
            onClick={onRefreshModels}
            disabled={isRefreshingModels}
            title="Refresh models from Groq API"
            className="p-1 text-stone hover:text-espresso rounded hover:bg-cream-200 transition-colors"
          >
            <RotateCw
              className={`w-3.5 h-3.5 ${isRefreshingModels ? 'animate-spin text-terracotta' : ''}`}
            />
          </button>
        </div>

        <div className="relative">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="w-full appearance-none bg-white border border-cream-400 rounded-xl px-3 py-2 text-xs font-mono text-espresso pr-8 focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta shadow-editorial-sm cursor-pointer"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name || m.id} {m.context ? `(${m.context})` : ''}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-stone">
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          </div>
        </div>

        {isReasoningModel && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-terracotta/10 border border-terracotta/20 text-terracotta text-[10px] font-mono">
            <Brain className="w-3 h-3" />
            <span>Reasoning Architecture (streams thinking trace)</span>
          </div>
        )}
      </div>

      {/* Dynamic Reasoning Effort (Animates when reasoning model is selected) */}
      <AnimatePresence>
        {isReasoningModel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden space-y-1.5 pt-1"
          >
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono font-medium text-espresso flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5 text-terracotta" />
                <span>Reasoning Effort</span>
              </label>
              <span className="text-[10px] font-mono text-stone uppercase">
                {parameters.reasoningEffort}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 bg-white border border-cream-400 rounded-xl">
              {['none', 'low', 'medium', 'high'].map((effort) => (
                <button
                  key={effort}
                  type="button"
                  onClick={() => updateParam('reasoningEffort', effort)}
                  className={`py-1 text-[11px] font-mono rounded-lg transition-all capitalize ${
                    parameters.reasoningEffort === effort
                      ? 'bg-espresso text-cream-100 font-semibold shadow-editorial-sm'
                      : 'text-stone hover:text-espresso hover:bg-cream-100'
                  }`}
                >
                  {effort}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Temperature Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono font-medium text-espresso">
            Temperature
          </label>
          <motion.span
            key={parameters.temperature}
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="px-2 py-0.5 rounded bg-white border border-cream-400 text-xs font-mono font-semibold text-terracotta shadow-editorial-sm"
          >
            {Number(parameters.temperature).toFixed(1)}
          </motion.span>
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
          <span>0.0 (Deterministic)</span>
          <span>1.0</span>
          <span>2.0 (Creative)</span>
        </div>
      </div>

      {/* Max Completion Tokens Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono font-medium text-espresso">
            Max Tokens
          </label>
          <motion.span
            key={parameters.maxCompletionTokens}
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="px-2 py-0.5 rounded bg-white border border-cream-400 text-xs font-mono font-semibold text-espresso shadow-editorial-sm"
          >
            {parameters.maxCompletionTokens}
          </motion.span>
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

      {/* Top P Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono font-medium text-espresso">
            Top P (Nucleus Sampling)
          </label>
          <motion.span
            key={parameters.topP}
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="px-2 py-0.5 rounded bg-white border border-cream-400 text-xs font-mono font-semibold text-espresso shadow-editorial-sm"
          >
            {Number(parameters.topP).toFixed(2)}
          </motion.span>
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

      {/* Stop Sequences Tag Input */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono font-medium text-espresso">
            Stop Sequences ({parameters.stopSequences.length}/4)
          </label>
        </div>

        <div className="bg-white border border-cream-400 rounded-xl p-2 min-h-[42px] flex flex-wrap gap-1.5 items-center shadow-editorial-sm">
          {parameters.stopSequences.map((seq, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cream-200 text-espresso text-xs font-mono border border-cream-300"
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
              placeholder={parameters.stopSequences.length === 0 ? 'Type delimiter & Enter' : '+ add'}
              className="flex-1 min-w-[90px] text-xs font-mono bg-transparent text-espresso placeholder:text-stone-light focus:outline-none py-0.5"
            />
          )}
        </div>
        <p className="text-[10px] text-stone font-sans">
          Press Enter or comma to register stop phrase
        </p>
      </div>

      {/* JSON Mode Toggle */}
      <div className="pt-2 border-t border-cream-400/80">
        <div className="flex items-center justify-between p-2.5 bg-white border border-cream-400 rounded-xl shadow-editorial-sm">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-terracotta" />
            <div>
              <div className="text-xs font-mono font-semibold text-espresso">
                JSON Object Mode
              </div>
              <div className="text-[10px] text-stone font-sans">
                Forces valid JSON completion
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateParam('jsonMode', !parameters.jsonMode)}
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
              parameters.jsonMode ? 'bg-terracotta' : 'bg-cream-400'
            }`}
          >
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md ${
                parameters.jsonMode ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
