import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Layers,
  CheckCircle2,
  CircleDashed,
  Cpu,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ArrowRight,
  BookOpen,
  Wand2,
  FileCheck
} from 'lucide-react';
import { PRESETS } from '../utils/promptAnalyzer';

export default function PromptAnalyzerCard({
  analysis,
  onApplyPreset,
  onRefineWithGroq,
  refinementData,
  isRefining,
  onApplyRefinedPrompt,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedRefined, setCopiedRefined] = useState(false);

  const {
    paradigm = 'Zero-Shot',
    description = '',
    detectedExamples = 0,
    techniques = [],
    anatomy = [],
    anatomyScore = 0,
    metrics = { wordCount: 0, charCount: 0, approxTokens: 0 },
  } = analysis || {};

  // Badge colors mapped for layoutId spring
  const badgeStyle = {
    'Zero-Shot': {
      bg: 'bg-stone-faint text-espresso border-stone-light/60',
      pill: 'bg-espresso text-cream-50',
      dot: 'bg-stone',
    },
    'One-Shot': {
      bg: 'bg-ochre-faint text-ochre border-ochre/40',
      pill: 'bg-ochre text-white',
      dot: 'bg-ochre',
    },
    'Few-Shot': {
      bg: 'bg-sage-faint text-sage border-sage/40',
      pill: 'bg-sage text-white',
      dot: 'bg-sage',
    },
  }[paradigm] || {
    bg: 'bg-stone-faint text-espresso border-cream-400',
    pill: 'bg-espresso text-cream-50',
    dot: 'bg-stone',
  };

  const handleCopyRefined = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedRefined(true);
    setTimeout(() => setCopiedRefined(false), 2000);
  };

  return (
    <div className="bg-[#F4EFE6] border border-cream-400 rounded-2xl shadow-editorial p-4 sm:p-5 transition-all">
      {/* Top Bar: Sheet Header & Animated Shot-Classification Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-cream-400/80">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cream-300 text-espresso shadow-editorial-sm">
            <Layers className="w-4 h-4 text-terracotta" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-mono text-stone font-semibold">
                Inspection Sheet
              </span>
              <span className="text-cream-400">•</span>
              <span className="text-xs text-stone-muted font-mono">
                {metrics.approxTokens} tokens (~{metrics.wordCount} words)
              </span>
            </div>
            <h2 className="font-serif text-lg text-espresso tracking-tight">
              Prompt Architecture & Paradigm
            </h2>
          </div>
        </div>

        {/* Animated Shot-Classification Pill with layoutId */}
        <div className="flex items-center gap-2">
          <div className="relative inline-flex items-center rounded-full p-1 bg-cream-200/90 border border-cream-400/90">
            {['Zero-Shot', 'One-Shot', 'Few-Shot'].map((p) => {
              const isActive = paradigm === p;
              return (
                <div key={p} className="relative z-10">
                  {isActive && (
                    <motion.div
                      layoutId="active-paradigm-pill"
                      className={`absolute inset-0 rounded-full shadow-editorial-sm ${badgeStyle.pill}`}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span
                    className={`relative z-20 block px-3 py-1 text-xs font-mono font-medium transition-colors ${
                      isActive ? 'text-white' : 'text-stone hover:text-espresso'
                    }`}
                  >
                    {p}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Center Details: Heuristic Description + Secondary Technique Chips */}
      <div className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-7">
          <p className="text-xs sm:text-sm text-espresso-soft font-sans leading-relaxed">
            {description}
          </p>
          
          {/* Secondary Technique Chips */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            <span className="text-[11px] font-mono text-stone uppercase tracking-wide mr-1">
              Techniques:
            </span>
            {techniques.length > 0 ? (
              techniques.map((tech) => (
                <span
                  key={tech.id}
                  className={`text-[11px] font-mono px-2 py-0.5 rounded-md border ${
                    tech.id === 'cot'
                      ? 'bg-terracotta-faint text-terracotta border-terracotta-border'
                      : tech.id === 'structured'
                      ? 'bg-sage-faint text-sage border-sage/30'
                      : 'bg-white text-espresso border-cream-400'
                  }`}
                >
                  {tech.label}
                </span>
              ))
            ) : (
              <span className="text-xs font-sans italic text-stone-light">
                No advanced chain-of-thought or schema markers detected
              </span>
            )}
          </div>
        </div>

        {/* Structural Anatomy Meter */}
        <div className="md:col-span-5 bg-white/70 border border-cream-400/80 rounded-xl p-3 shadow-editorial-inner">
          <div className="flex items-center justify-between mb-2 pb-1 border-b border-cream-300">
            <span className="text-[11px] font-mono uppercase tracking-wider text-stone font-semibold">
              Structural Anatomy
            </span>
            <span className="text-[11px] font-mono font-medium text-terracotta">
              {anatomyScore} / 4 Pips
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {anatomy.map((item, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-1.5 p-1.5 rounded-lg border text-xs transition-colors ${
                  item.active
                    ? 'bg-cream-100 border-cream-400 text-espresso'
                    : 'bg-transparent border-dashed border-cream-400/60 text-stone-light'
                }`}
              >
                {item.active ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-sage flex-shrink-0 mt-0.5" />
                ) : (
                  <CircleDashed className="w-3.5 h-3.5 text-stone-light flex-shrink-0 mt-0.5" />
                )}
                <div className="overflow-hidden">
                  <div className="font-mono text-[11px] font-semibold truncate leading-tight">
                    {item.name}
                  </div>
                  <div className="text-[10px] text-stone truncate font-sans">
                    {item.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Action Strip: 1-Click Tactile Presets & Refine Button */}
      <div className="pt-3 border-t border-cream-400/80 flex flex-wrap items-center justify-between gap-3">
        {/* Preset Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-stone uppercase tracking-wide">
            Editorial Presets:
          </span>
          <button
            type="button"
            onClick={() => onApplyPreset(PRESETS.zeroShot)}
            className="px-2.5 py-1 text-xs font-mono font-medium rounded-lg bg-white hover:bg-cream-200 text-espresso border border-cream-400 shadow-editorial-sm transition-all active:scale-95"
          >
            Zero-Shot
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset(PRESETS.oneShot)}
            className="px-2.5 py-1 text-xs font-mono font-medium rounded-lg bg-white hover:bg-ochre-faint text-ochre border border-ochre/40 shadow-editorial-sm transition-all active:scale-95"
          >
            One-Shot
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset(PRESETS.fewShot)}
            className="px-2.5 py-1 text-xs font-mono font-medium rounded-lg bg-white hover:bg-sage-faint text-sage border border-sage/40 shadow-editorial-sm transition-all active:scale-95"
          >
            Few-Shot (JSON)
          </button>
        </div>

        {/* Refine with Groq 8B Button */}
        <div>
          <button
            type="button"
            disabled={isRefining}
            onClick={async () => {
              setDrawerOpen(true);
              if (onRefineWithGroq) {
                await onRefineWithGroq();
              }
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-espresso hover:bg-espresso-soft text-cream-50 font-sans text-xs font-medium border border-espresso shadow-editorial transition-all active:scale-95 disabled:opacity-50"
          >
            {isRefining ? (
              <Sparkles className="w-3.5 h-3.5 animate-spin text-terracotta" />
            ) : (
              <Wand2 className="w-3.5 h-3.5 text-terracotta" />
            )}
            <span>Refine with Groq 8B</span>
            {refinementData && !isRefining && (
              <span className="w-2 h-2 rounded-full bg-terracotta"></span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Refinement Critique Drawer */}
      <AnimatePresence>
        {drawerOpen && (refinementData || isRefining) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden mt-3"
          >
            <div className="bg-white rounded-xl border border-cream-400 p-4 shadow-editorial">
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-cream-300">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-terracotta" />
                  <span className="font-serif text-base text-espresso">
                    Groq 8B Editorial Critique & Refined Prompt
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="text-stone hover:text-espresso p-1 rounded-md text-xs font-mono"
                >
                  Dismiss
                </button>
              </div>

              {isRefining ? (
                <div className="py-6 flex items-center justify-center gap-2 text-stone text-xs font-mono">
                  <Sparkles className="w-4 h-4 text-terracotta animate-spin" />
                  Streaming critique from Groq LPU...
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs text-espresso whitespace-pre-wrap font-sans leading-relaxed bg-cream-100 p-3 rounded-lg border border-cream-300">
                    {refinementData}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyRefined(refinementData)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono bg-cream-200 hover:bg-cream-300 text-espresso transition-colors border border-cream-400"
                    >
                      {copiedRefined ? <Check className="w-3.5 h-3.5 text-sage" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedRefined ? 'Copied' : 'Copy Critique'}</span>
                    </button>
                    {onApplyRefinedPrompt && (
                      <button
                        type="button"
                        onClick={() => {
                          onApplyRefinedPrompt();
                          setDrawerOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-sans font-medium bg-terracotta hover:bg-terracotta-hover text-white transition-colors shadow-editorial-sm"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>Apply Rewritten Prompt</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
