import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Square, ChevronDown, ChevronRight, Terminal, Trash2, SlidersHorizontal, CornerDownLeft } from 'lucide-react';

export default function PromptWorkspace({
  prompt,
  setPrompt,
  systemPrompt,
  setSystemPrompt,
  onRunInference,
  onStopInference,
  isStreaming,
  analysis,
}) {
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);

  const handleKeyDown = (e) => {
    // Cmd + Enter or Ctrl + Enter to run inference
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isStreaming) {
        onRunInference();
      }
    }
  };

  const clearAll = () => {
    setPrompt('');
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Collapsible System Prompt Drawer */}
      <div className="bg-[#F4EFE6] border border-cream-400 rounded-xl overflow-hidden shadow-editorial-sm transition-all">
        <button
          type="button"
          onClick={() => setShowSystemPrompt(!showSystemPrompt)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs font-mono font-medium text-espresso hover:bg-cream-300/40 transition-colors"
        >
          <div className="flex items-center gap-2">
            {showSystemPrompt ? (
              <ChevronDown className="w-3.5 h-3.5 text-stone" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-stone" />
            )}
            <span className="uppercase tracking-wider text-stone font-semibold text-[11px]">
              System Instruction / Persona Framing
            </span>
            {systemPrompt.trim() && (
              <span className="px-1.5 py-0.2 text-[10px] bg-terracotta/10 text-terracotta rounded font-mono">
                Active
              </span>
            )}
          </div>
          <span className="text-[11px] text-stone font-sans">
            {showSystemPrompt ? 'Hide Drawer' : 'Configure Persona & Rules'}
          </span>
        </button>

        <AnimatePresence>
          {showSystemPrompt && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-t border-cream-400/80 p-3.5 bg-white"
            >
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Define role framing, behavioral boundaries, or persona (e.g., 'You are a meticulous architectural scholar...')."
                rows={3}
                className="w-full bg-cream-50/50 border border-cream-400 rounded-lg p-3 text-xs font-mono text-espresso placeholder:text-stone-light focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta resize-y"
              />
              <div className="flex justify-between items-center mt-1.5 text-[10px] text-stone font-mono">
                <span>Directs global model tone across turns</span>
                <span>{systemPrompt.length} chars</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Prompt Editor Area */}
      <div className="bg-white border border-cream-400 rounded-2xl p-4 sm:p-5 shadow-editorial relative focus-within:border-terracotta/80 focus-within:ring-1 focus-within:ring-terracotta/40 transition-all">
        {/* Editor Bar Header */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-cream-400/70">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-terracotta" />
            <span className="text-xs font-mono uppercase tracking-wider text-stone font-semibold">
              Prompt Editor
            </span>
            <span className="text-cream-400">•</span>
            <span className="text-xs text-stone font-mono">JetBrains Mono</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2 py-0.5 rounded-md bg-cream-200 border border-cream-400 text-[11px] font-mono text-stone">
              {analysis?.metrics?.approxTokens || 0} tokens
            </div>
            {prompt.trim() && (
              <button
                type="button"
                onClick={clearAll}
                title="Clear editor"
                className="p-1 text-stone hover:text-terracotta hover:bg-cream-200 rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Textarea */}
        <div className="relative min-h-[220px]">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Compose your prompt, demonstration exemplars, or instruction here..."
            rows={10}
            className="w-full h-full min-h-[220px] bg-transparent text-sm font-mono text-espresso leading-relaxed placeholder:text-stone-light/70 focus:outline-none resize-y selection:bg-terracotta/20 selection:text-terracotta"
            spellCheck={false}
          />
        </div>

        {/* Action Tray */}
        <div className="pt-3 mt-2 border-t border-cream-400/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-stone">
            <span className="hidden sm:inline-flex items-center gap-1 bg-cream-200 px-2 py-1 rounded text-[11px] text-stone-muted border border-cream-300">
              <CornerDownLeft className="w-3 h-3" />
              <span>⌘ + Enter to execute</span>
            </span>
            <span className="text-[11px]">
              {prompt.length} characters
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isStreaming ? (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onStopInference}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-espresso hover:bg-espresso-soft text-white font-sans text-xs font-semibold shadow-editorial transition-all"
              >
                <Square className="w-3.5 h-3.5 fill-current text-terracotta" />
                <span>Stop Streaming</span>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onRunInference}
                disabled={!prompt.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white font-sans text-xs font-semibold shadow-editorial transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Run Inference</span>
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
