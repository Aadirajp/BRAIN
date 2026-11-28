import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  Layers,
  KeyRound,
  Terminal,
  Cpu,
  ChevronDown,
  SquarePen,
  Sparkles,
  Zap
} from 'lucide-react';

export default function HeaderBar({
  apiKey,
  keyStatus,
  models,
  selectedModel,
  setSelectedModel,
  activeRoutedModel,
  analysis,
  activeSidebarTab,
  setActiveSidebarTab,
  onNewChat,
}) {
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);

  const statusDot = {
    connected: 'bg-sage',
    invalid: 'bg-terracotta',
    empty: 'bg-stone',
  }[keyStatus || 'empty'];

  const paradigmBadge = {
    'Zero-Shot': 'bg-[#23201C] text-[#E7E5E4] border-[#38342F]',
    'One-Shot': 'bg-ochre/15 text-ochre border-ochre/40',
    'Few-Shot': 'bg-sage/15 text-sage border-sage/40',
  }[analysis?.paradigm || 'Zero-Shot'];

  const toggleTab = (tab) => {
    setActiveSidebarTab(activeSidebarTab === tab ? null : tab);
  };

  const isAuto = selectedModel === 'auto';
  const currentModel = models.find((m) => m.id === selectedModel) || { id: selectedModel, name: selectedModel };

  return (
    <header className="border-b border-[#2D2924] bg-[#141311]/90 backdrop-blur-md sticky top-0 z-30 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        
        {/* Left: Brand + Quick Model Dropdown Pill */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1E1B18] text-[#FAF7F2] flex items-center justify-center border border-[#38342F] shadow-editorial-sm flex-shrink-0 p-1">
              <img
                src="/brain-logo.png"
                alt="BRAIN Logo"
                className="w-full h-full object-contain invert"
              />
            </div>
            <h1 className="font-serif text-xl sm:text-2xl text-[#FAF7F2] tracking-tight font-semibold">
              BRAIN
            </h1>
          </div>

          <div className="h-4 w-px bg-[#2D2924] mx-1 hidden sm:block" />

          {/* Quick Model Selector Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono shadow-editorial-sm transition-all cursor-pointer ${
                isAuto
                  ? 'bg-[#1E1B18] hover:bg-[#282420] border-terracotta/40 text-[#FAF7F2]'
                  : 'bg-[#1E1B18] hover:bg-[#282420] border-[#38342F] text-[#FAF7F2]'
              }`}
            >
              {isAuto ? (
                <Zap className="w-3.5 h-3.5 text-terracotta fill-terracotta/30" />
              ) : (
                <Cpu className="w-3.5 h-3.5 text-terracotta" />
              )}
              <span className="font-medium max-w-[140px] sm:max-w-[200px] truncate">
                {isAuto ? `Auto: ${activeRoutedModel?.badge || 'Smart'}` : (currentModel.name || currentModel.id)}
              </span>
              <ChevronDown className="w-3 h-3 text-stone" />
            </button>

            {/* Model Dropdown Menu */}
            <AnimatePresence>
              {modelDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setModelDropdownOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-0 top-full mt-1.5 w-72 bg-[#1C1917] border border-[#38342F] rounded-xl shadow-dark-editorial z-50 py-1.5 max-h-80 overflow-y-auto"
                  >
                    <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-stone-light border-b border-[#2D2924]">
                      Model Selection
                    </div>

                    {/* Auto Option */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedModel('auto');
                        setModelDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 text-xs font-mono flex items-center justify-between border-b border-[#2D2924] transition-colors cursor-pointer ${
                        selectedModel === 'auto'
                          ? 'bg-[#2A2622] text-terracotta font-semibold'
                          : 'text-[#FAF7F2] hover:bg-[#24201D]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-terracotta fill-terracotta/30" />
                        <div>
                          <div className="font-semibold flex items-center gap-1.5">
                            Auto (Optimal Router)
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-terracotta/15 text-terracotta border border-terracotta/30">
                              Recommended
                            </span>
                          </div>
                          <div className="text-[10px] text-stone">
                            Routes images, reasoning, or 70B automatically
                          </div>
                        </div>
                      </div>
                    </button>

                    <div className="px-3 pt-2 pb-1 text-[10px] font-mono uppercase tracking-wider text-stone-muted border-b border-[#2D2924]">
                      Manual Model Override
                    </div>

                    {models.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedModel(m.id);
                          setModelDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs font-mono flex items-center justify-between transition-colors cursor-pointer ${
                          selectedModel === m.id
                            ? 'bg-[#2A2622] text-terracotta font-semibold'
                            : 'text-[#FAF7F2] hover:bg-[#24201D]'
                        }`}
                      >
                        <span className="truncate max-w-[150px]">{m.name || m.id}</span>
                        <div className="flex items-center gap-1">
                          {m.provider === 'gemini' ? (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30 font-medium">
                              Gemini
                            </span>
                          ) : (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 font-medium">
                              Groq
                            </span>
                          )}
                          {m.isVision && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-sage/15 text-sage border border-sage/30">
                              Vision
                            </span>
                          )}
                          {m.isReasoning && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-terracotta/10 text-terracotta">
                              Reasoning
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* New Chat Action Button */}
          {onNewChat && (
            <button
              type="button"
              onClick={onNewChat}
              title="Start a new chat (clears history)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#201D1A] hover:bg-[#2A2622] border border-[#38342F] text-xs font-mono text-[#FAF7F2] shadow-editorial-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <SquarePen className="w-3.5 h-3.5 text-terracotta" />
              <span className="font-medium hidden sm:inline">New Chat</span>
            </button>
          )}
        </div>

        {/* Right: Paradigm Badge + Sidebar Trigger Icons */}
        <div className="flex items-center gap-2">
          
          {/* Active Paradigm Pill */}
          <button
            type="button"
            onClick={() => toggleTab('analyzer')}
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-mono font-medium shadow-editorial-sm transition-all hover:scale-105 ${paradigmBadge}`}
            title="Click to inspect prompt paradigm"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
            <span>{analysis?.paradigm || 'Zero-Shot'}</span>
          </button>

          {/* Quick Icon Actions to open side drawers */}
          <div className="flex items-center gap-1 bg-[#1E1B18]/80 border border-[#38342F] rounded-full p-1 shadow-editorial-sm">
            
            {/* Prompt Analyzer Icon */}
            <button
              type="button"
              onClick={() => toggleTab('analyzer')}
              title="Prompt Analyzer"
              className={`p-1.5 rounded-full transition-all relative ${
                activeSidebarTab === 'analyzer'
                  ? 'bg-terracotta text-white shadow-sm'
                  : 'text-stone-light hover:text-white hover:bg-[#282420]'
              }`}
            >
              <Layers className="w-4 h-4" />
              {analysis?.demonstrationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-terracotta" />
              )}
            </button>

            {/* System Persona Icon */}
            <button
              type="button"
              onClick={() => toggleTab('system')}
              title="System Persona & Framing"
              className={`p-1.5 rounded-full transition-all ${
                activeSidebarTab === 'system'
                  ? 'bg-terracotta text-white shadow-sm'
                  : 'text-stone-light hover:text-white hover:bg-[#282420]'
              }`}
            >
              <Terminal className="w-4 h-4" />
            </button>

            {/* Parameters Icon */}
            <button
              type="button"
              onClick={() => toggleTab('parameters')}
              title="LPU Hardware Parameters"
              className={`p-1.5 rounded-full transition-all ${
                activeSidebarTab === 'parameters'
                  ? 'bg-terracotta text-white shadow-sm'
                  : 'text-stone-light hover:text-white hover:bg-[#282420]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* API Key Vault Icon */}
            <button
              type="button"
              onClick={() => toggleTab('vault')}
              title="API Key & Cluster Settings"
              className={`p-1.5 rounded-full transition-all relative ${
                activeSidebarTab === 'vault'
                  ? 'bg-terracotta text-white shadow-sm'
                  : 'text-stone-light hover:text-white hover:bg-[#282420]'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span
                className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-[#1E1B18] ${statusDot}`}
              />
            </button>
          </div>

        </div>

      </div>
    </header>
  );
}
