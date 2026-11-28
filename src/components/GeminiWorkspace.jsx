import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Square,
  Sparkles,
  Layers,
  Terminal,
  SlidersHorizontal,
  Trash2,
  Brain,
  Copy,
  Check,
  Download,
  RotateCcw,
  Clock,
  Gauge,
  ChevronDown,
  ChevronUp,
  SquarePen,
  Pin,
  Eye,
  EyeOff,
  Minimize2,
  Paperclip,
  Image as ImageIcon,
  FileText,
  X,
  Zap
} from 'lucide-react';

import { estimateTokens, formatTokens } from '../utils/contextManager';
import { processFileList } from '../utils/fileHandler';

// Code Block with Copy Feedback
function CodeBlock({ code, language }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-cream-400 dark:border-[#38342F] bg-espresso dark:bg-[#0D0C0B] text-cream-50 shadow-editorial-sm">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-espresso-soft dark:bg-[#181614] border-b border-espresso-muted dark:border-[#2D2924] text-[11px] font-mono">
        <span className="text-terracotta uppercase tracking-wider font-semibold">
          {language || 'text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-stone-light hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-sage" />
              <span className="text-sage">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed selection:bg-terracotta/30">
        <code>{code}</code>
      </div>
    </div>
  );
}

// Markdown formatting helper
function FormattedMarkdown({ content }) {
  if (!content) return null;

  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-espresso dark:text-[#FAF7F2] text-sm leading-relaxed font-sans">
      {parts.map((part, index) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstLineEnd = part.indexOf('\n');
          const lang = part.slice(3, firstLineEnd).trim();
          const code = part.slice(firstLineEnd + 1, -3);
          return <CodeBlock key={index} code={code} language={lang} />;
        }

        const lines = part.split('\n');
        return (
          <div key={index} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={lIdx} className="h-2" />;
              }
              if (line.startsWith('# ')) {
                return (
                  <h1 key={lIdx} className="font-serif text-2xl text-espresso dark:text-[#FAF7F2] font-normal pt-2 pb-1 border-b border-cream-400/60 dark:border-[#38342F]">
                    {line.slice(2)}
                  </h1>
                );
              }
              if (line.startsWith('## ')) {
                return (
                  <h2 key={lIdx} className="font-serif text-xl text-espresso dark:text-[#FAF7F2] font-normal pt-2">
                    {line.slice(3)}
                  </h2>
                );
              }
              if (line.startsWith('### ')) {
                return (
                  <h3 key={lIdx} className="font-mono text-xs font-bold uppercase tracking-wider text-terracotta pt-2">
                    {line.slice(4)}
                  </h3>
                );
              }
              if (line.startsWith('> ')) {
                return (
                  <blockquote key={lIdx} className="pl-3 border-l-2 border-terracotta text-stone dark:text-stone-light italic text-xs my-1 bg-cream-200/40 dark:bg-[#23201C] py-1 rounded-r">
                    {line.slice(2)}
                  </blockquote>
                );
              }
              if (/^[-*]\s/.test(trimmed)) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-2 text-xs">
                    <span className="text-terracotta text-base leading-none">•</span>
                    <span>{parseInline(trimmed.replace(/^[-*]\s/, ''))}</span>
                  </div>
                );
              }
              if (/^\d+\.\s/.test(trimmed)) {
                const num = trimmed.match(/^\d+/)?.[0];
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-2 text-xs">
                    <span className="font-mono text-[11px] text-terracotta font-semibold">{num}.</span>
                    <span>{parseInline(trimmed.replace(/^\d+\.\s/, ''))}</span>
                  </div>
                );
              }

              return (
                <p key={lIdx} className="text-xs sm:text-sm text-espresso-soft dark:text-[#E7E5E4] leading-relaxed">
                  {parseInline(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function parseInline(text) {
  if (!text) return text;
  const segments = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return segments.map((seg, idx) => {
    if (seg.startsWith('`') && seg.endsWith('`')) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-cream-300 dark:bg-[#2A2622] font-mono text-[11px] text-espresso dark:text-[#FAF7F2] border border-cream-400 dark:border-[#38342F]">
          {seg.slice(1, -1)}
        </code>
      );
    }
    if (seg.startsWith('**') && seg.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-espresso dark:text-[#FAF7F2]">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (seg.startsWith('*') && seg.endsWith('*')) {
      return (
        <em key={idx} className="italic text-stone-muted dark:text-stone-light">
          {seg.slice(1, -1)}
        </em>
      );
    }
    return seg;
  });
}

// Single Turn in Conversation (Natural text conversation thread)
function ConversationTurnItem({ turn, onTogglePin, onToggleMute }) {
  const [copiedResponse, setCopiedResponse] = React.useState(false);
  const [reasoningOpen, setReasoningOpen] = React.useState(false); // Collapsed by default for clean text conversation

  const handleCopy = () => {
    if (!turn.response) return;
    navigator.clipboard.writeText(turn.response);
    setCopiedResponse(true);
    setTimeout(() => setCopiedResponse(false), 2000);
  };

  const handleDownload = () => {
    if (!turn.response) return;
    const blob = new Blob([turn.response], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `brain-${turn.id || Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const userTokCount = turn.userTokens || estimateTokens(turn.userPrompt);
  const respTokCount = turn.responseTokens || turn.telemetry?.completionTokens || estimateTokens(turn.response);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`space-y-4 my-3 transition-all ${turn.muted ? 'opacity-50 grayscale-[35%]' : ''}`}
    >
      {/* 1. User Message (Right-aligned sleek conversational bubble) */}
      <div className="flex flex-col items-end group">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[#1E1B18] border border-[#332F2A] px-4 py-3 shadow-editorial-sm text-espresso dark:text-[#FAF7F2]">
          {/* Attached Images */}
          {turn.attachedImages && turn.attachedImages.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2.5">
              {turn.attachedImages.map((img, idx) => (
                <div
                  key={idx}
                  className="relative rounded-xl overflow-hidden border border-[#38342F] max-w-[200px] max-h-[140px] bg-[#141210]"
                >
                  <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}

          {/* Attached Files */}
          {turn.attachedFiles && turn.attachedFiles.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {turn.attachedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#282420] border border-[#38342F] text-xs font-mono text-stone-light"
                >
                  <FileText className="w-3.5 h-3.5 text-terracotta flex-shrink-0" />
                  <span className="font-medium text-[#FAF7F2] truncate max-w-[160px]">{file.name}</span>
                </div>
              ))}
            </div>
          )}

          <p className="text-sm font-sans leading-relaxed whitespace-pre-wrap selection:bg-terracotta/20">
            {turn.userPrompt}
          </p>
        </div>

        {/* Discreet User Metadata & Quick Controls on Hover */}
        <div className="flex items-center gap-2 mt-1 mr-1 text-[10px] font-mono text-stone opacity-0 group-hover:opacity-100 transition-opacity">
          <span>~{userTokCount} tok</span>
          {turn.pinned && (
            <span className="text-terracotta flex items-center gap-0.5">
              <Pin className="w-2.5 h-2.5 fill-terracotta" /> Pinned
            </span>
          )}
          {turn.muted && <span className="text-red-400">Muted</span>}
          {onTogglePin && (
            <button
              type="button"
              onClick={() => onTogglePin(turn.id)}
              className="hover:text-terracotta cursor-pointer"
              title="Pin/Unpin message"
            >
              <Pin className={`w-3 h-3 ${turn.pinned ? 'fill-terracotta text-terracotta' : ''}`} />
            </button>
          )}
          {onToggleMute && (
            <button
              type="button"
              onClick={() => onToggleMute(turn.id)}
              className="hover:text-red-400 cursor-pointer"
              title="Mute/Unmute message"
            >
              {turn.muted ? <EyeOff className="w-3 h-3 text-red-400" /> : <Eye className="w-3 h-3" />}
            </button>
          )}
        </div>
      </div>

      {/* 2. AI Assistant Message (Left-aligned natural conversation flow) */}
      <div className="flex items-start gap-3 group">
        {/* Avatar */}
        <div className="w-7 h-7 rounded-lg bg-[#1E1B18] border border-[#38342F] p-1 flex-shrink-0 mt-0.5 shadow-sm">
          <img src="/brain-logo.png" alt="BRAIN" className="w-full h-full object-contain invert" />
        </div>

        {/* Assistant Content */}
        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Discreet Collapsed Reasoning Trace */}
          {turn.reasoning && (
            <div>
              <button
                type="button"
                onClick={() => setReasoningOpen(!reasoningOpen)}
                className="inline-flex items-center gap-1.5 py-0.5 px-2 rounded-lg bg-[#1A1816] hover:bg-[#221F1C] border border-[#2D2924] text-[11px] font-mono text-stone hover:text-stone-light transition-all cursor-pointer"
              >
                <Brain className="w-3 h-3 text-terracotta" />
                <span>{reasoningOpen ? 'Hide thought process' : 'Thought for a moment'}</span>
                {reasoningOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              <AnimatePresence>
                {reasoningOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-1.5 pl-3 border-l-2 border-[#38342F] text-xs font-mono text-stone-muted dark:text-[#8C847A] leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto"
                  >
                    {turn.reasoning}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Actual Response Content */}
          {turn.response ? (
            <div className="text-sm font-sans text-espresso dark:text-[#FAF7F2] leading-relaxed selection:bg-terracotta/20">
              <FormattedMarkdown content={turn.response} />
              {turn.isStreaming && (
                <span className="inline-block w-1.5 h-3.5 ml-1 bg-terracotta animate-pulse align-middle" />
              )}
            </div>
          ) : turn.isStreaming ? (
            <div className="flex items-center gap-2 py-2 text-stone font-mono text-xs">
              <span className="w-2 h-2 rounded-full bg-terracotta animate-pulse" />
              <span>Thinking...</span>
            </div>
          ) : null}

          {/* Discreet Footer Actions (Model, Tokens, Speed, Copy) */}
          {turn.response && !turn.isStreaming && (
            <div className="flex items-center gap-2.5 pt-1 text-[11px] font-mono text-stone dark:text-[#8C847A]">
              <span className="text-[10px] text-stone-muted truncate max-w-[160px]">
                {turn.model}
              </span>
              <span>•</span>
              <span className="text-[10px] text-stone-muted">
                {respTokCount} tok
              </span>
              {turn.telemetry?.speedTokPerSec > 0 && (
                <>
                  <span>•</span>
                  <span className="text-[10px] text-terracotta font-medium">
                    {turn.telemetry.speedTokPerSec} tok/s
                  </span>
                </>
              )}
              <span>•</span>
              <button
                type="button"
                onClick={handleCopy}
                className="hover:text-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedResponse ? (
                  <>
                    <Check className="w-3 h-3 text-sage" />
                    <span className="text-sage">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function GeminiWorkspace({
  prompt,
  setPrompt,
  systemPrompt,
  onRunInference,
  onStopInference,
  isStreaming,
  chatHistory = [],
  selectedModel,
  activeRoutedModel,
  analysis,
  onOpenSidebarTab,
  onNewChat,
  // File & Image Attachments
  attachedFiles = [],
  setAttachedFiles,
  // Context management props
  contextUsage,
  parameters,
  onTogglePin,
  onToggleMute,
  onCompactContext,
  isCompacting,
}) {
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  // Auto scroll down as new tokens stream or new turns appear
  useEffect(() => {
    if (chatHistory.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isStreaming]);

  // Handle adding processed files and images
  const handleAddFiles = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    try {
      const processed = await processFileList(fileList);
      setAttachedFiles((prev) => [...prev, ...processed]);
    } catch (err) {
      console.error('File read error:', err);
    }
  };

  const handleRemoveAttachment = (id) => {
    setAttachedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  // Clipboard paste support (paste screenshots directly!)
  const handlePaste = async (e) => {
    if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
      e.preventDefault();
      await handleAddFiles(e.clipboardData.files);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleAddFiles(e.dataTransfer.files);
    }
  };

  // Pressing Enter sends msg to AI and clears the chatbox; Shift + Enter creates a newline
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && (prompt.trim() || attachedFiles.length > 0)) {
        onRunInference();
      }
    }
  };

  const hasOutput = chatHistory.length > 0;

  return (
    <div className="flex-1 flex flex-col justify-between max-w-4xl w-full mx-auto pb-6">
      
      {/* 1. Main Stage / Conversation Area */}
      <div className="flex-1 space-y-6 pt-2 pb-8">
        
        {/* Empty State / Welcome Hero (Original Clean Gemini Style) */}
        {!hasOutput && (
          <div className="min-h-[380px] flex flex-col items-center justify-center text-center px-4">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-4 max-w-lg"
            >
              {/* Attached BRAIN Logo in Hero */}
              <div className="w-14 h-14 rounded-2xl bg-[#F4EFE6] dark:bg-[#1E1B18] border border-cream-400 dark:border-[#38342F] p-2.5 mx-auto flex items-center justify-center shadow-editorial-sm text-terracotta">
                <img
                  src="/brain-logo.png"
                  alt="BRAIN Logo"
                  className="w-full h-full object-contain dark:invert"
                />
              </div>

              <div>
                <h2 className="font-serif text-3xl sm:text-4xl text-espresso dark:text-[#FAF7F2] tracking-tight font-semibold">
                  BRAIN
                </h2>
                <p className="text-stone dark:text-[#A8A29E] text-xs sm:text-sm font-sans mt-2 leading-relaxed">
                  Enter any prompt below. BRAIN automatically figures out whether your prompt is a <strong className="text-espresso dark:text-white font-semibold">Zero-Shot</strong>, <strong className="text-ochre font-semibold">One-Shot</strong>, or <strong className="text-sage font-semibold">Few-Shot</strong> pattern.
                </p>
              </div>

              {/* Dynamic Live Detection Insight Pill */}
              <div className="pt-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1E1B18] border border-cream-400 dark:border-[#38342F] text-xs font-mono shadow-editorial-sm dark:shadow-dark-editorial">
                  <span className="text-stone dark:text-[#A8A29E]">Live Paradigm:</span>
                  <span
                    className={`font-semibold ${
                      analysis?.paradigm === 'Few-Shot'
                        ? 'text-sage'
                        : analysis?.paradigm === 'One-Shot'
                        ? 'text-ochre'
                        : 'text-stone dark:text-stone-light'
                    }`}
                  >
                    {analysis?.paradigm} ({analysis?.demonstrationCount || 0} demonstrations)
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Multi-Turn Conversation History */}
        {hasOutput && (
          <div className="space-y-6">
            {/* Conversation Active Header Strip */}
            <div className="flex items-center justify-between pb-2 border-b border-cream-300 dark:border-[#2D2924] text-xs font-mono text-stone">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sage" />
                <span>Session Active • {chatHistory.length} message{chatHistory.length === 1 ? '' : 's'}</span>
              </div>
              {onNewChat && (
                <button
                  type="button"
                  onClick={onNewChat}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cream-200 hover:bg-cream-300 dark:bg-[#201D1A] dark:hover:bg-[#2A2622] border border-cream-400 dark:border-[#38342F] text-xs font-mono text-espresso dark:text-[#FAF7F2] transition-all cursor-pointer"
                >
                  <SquarePen className="w-3 h-3 text-terracotta" />
                  <span>New Chat</span>
                </button>
              )}
            </div>

            {/* Render Each Turn */}
            {chatHistory.map((turn) => (
              <ConversationTurnItem
                key={turn.id}
                turn={turn}
                onTogglePin={onTogglePin}
                onToggleMute={onToggleMute}
              />
            ))}

            {/* Scroll Anchor */}
            <div ref={messagesEndRef} className="h-2" />
          </div>
        )}

      </div>

      {/* 2. Floating Gemini-Style Input Box */}
      <div className="sticky bottom-4 z-20">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`bg-white dark:bg-[#1C1917] border rounded-3xl p-3 sm:p-4 shadow-editorial-hover dark:shadow-dark-editorial focus-within:border-terracotta/70 focus-within:ring-2 focus-within:ring-terracotta/20 transition-all ${
            isDragging
              ? 'border-terracotta ring-2 ring-terracotta/30 bg-[#221B18]'
              : 'border-cream-400 dark:border-[#38342F]'
          }`}
        >
          {/* Drag Overlay Hint */}
          {isDragging && (
            <div className="py-6 text-center text-xs font-mono text-terracotta flex items-center justify-center gap-2">
              <Paperclip className="w-4 h-4 animate-bounce" />
              <span>Drop files or images here to attach to prompt</span>
            </div>
          )}

          {/* Attachment Previews Ribbon */}
          {!isDragging && attachedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2 pb-2.5 border-b border-cream-300 dark:border-[#2D2924]">
              {attachedFiles.map((file) => (
                <div
                  key={file.id}
                  className="relative group flex items-center gap-2 p-1.5 rounded-xl bg-[#221F1C] border border-[#38342F] text-xs font-mono text-[#FAF7F2] max-w-[240px]"
                >
                  {file.type === 'image' ? (
                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#38342F] flex-shrink-0 bg-black">
                      <img src={file.dataUrl} alt={file.name} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-[#2A2622] flex items-center justify-center flex-shrink-0 text-terracotta">
                      <FileText className="w-4 h-4" />
                    </div>
                  )}
                  <div className="overflow-hidden pr-4 flex-1">
                    <div className="truncate font-medium text-[11px]">{file.name}</div>
                    <div className="text-[9px] text-stone">{file.sizeFormatted}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(file.id)}
                    className="absolute top-1 right-1 p-0.5 rounded-md bg-black/60 hover:bg-terracotta text-stone hover:text-white transition-colors cursor-pointer"
                    title="Remove attachment"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Main Prompt Textarea */}
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              attachedFiles.length > 0
                ? 'Ask BRAIN anything about the attached file(s) or image(s)...'
                : 'Ask BRAIN anything... (Press Enter to send, paste or drop files/images)'
            }
            rows={Math.min(8, Math.max(2, prompt.split('\n').length))}
            className="w-full bg-transparent text-sm font-mono text-espresso dark:text-[#FAF7F2] leading-relaxed placeholder:text-stone-light dark:placeholder:text-[#6A645D] focus:outline-none resize-none selection:bg-terracotta/20"
          />

          {/* Hidden File & Image Inputs */}
          <input
            type="file"
            ref={fileInputRef}
            multiple
            accept=".txt,.md,.js,.jsx,.ts,.tsx,.py,.json,.csv,.html,.css,.yaml,.yml,.xml,.sql,.sh,.c,.cpp,.rs,.go,.java,.pdf"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleAddFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            type="file"
            ref={imageInputRef}
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleAddFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {/* Bottom Control Bar inside Prompt Box */}
          <div className="flex items-center justify-between pt-2 border-t border-cream-300/80 dark:border-[#2E2A25] mt-1 flex-wrap gap-2">
            
            {/* Left Tool Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap">
              
              {/* Live Detected Paradigm Chip */}
              <button
                type="button"
                onClick={() => onOpenSidebarTab('analyzer')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-mono transition-colors ${
                  analysis?.paradigm === 'Few-Shot'
                    ? 'bg-sage-faint dark:bg-sage/10 text-sage border-sage/40'
                    : analysis?.paradigm === 'One-Shot'
                    ? 'bg-ochre-faint dark:bg-ochre/10 text-ochre border-ochre/40'
                    : 'bg-cream-100 dark:bg-[#282420] text-stone dark:text-stone-light border-cream-400 dark:border-[#38342F] hover:text-espresso'
                }`}
                title="Inspect real-time prompt breakdown"
              >
                <Layers className="w-3 h-3 text-terracotta" />
                <span className="font-semibold">{analysis?.paradigm || 'Zero-Shot'}</span>
                {analysis?.demonstrationCount > 0 && (
                  <span className="text-[10px] opacity-80">({analysis.demonstrationCount})</span>
                )}
              </button>

              {/* Live Context Window Gauge Pill & Breakdown Popover */}
              {contextUsage && (
                <div className="relative group">
                  <button
                    type="button"
                    onClick={() => onOpenSidebarTab('parameters')}
                    className="flex flex-col items-center justify-center px-2.5 py-1 rounded-full bg-cream-100 dark:bg-[#201D1A] hover:bg-cream-200 dark:hover:bg-[#282420] border border-cream-400 dark:border-[#38342F] text-[11px] font-mono transition-all cursor-pointer select-none"
                    title="Context Window Gauge (Hover for breakdown)"
                  >
                    <div className="flex items-center gap-1.5 leading-none">
                      <Gauge className="w-3 h-3 text-terracotta" />
                      <span className="font-semibold text-espresso dark:text-[#FAF7F2]">
                        {formatTokens(contextUsage.usedTokens)} / {formatTokens(contextUsage.effectiveBudget)}
                      </span>
                    </div>
                    {/* Subtle hairline progress bar */}
                    <div className="w-full bg-[#2E2A25] h-[2px] rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${contextUsage.percentage}%`,
                          backgroundColor: contextUsage.statusHex,
                        }}
                      />
                    </div>
                  </button>

                  {/* Obsidian Noir Hover Breakdown Tooltip */}
                  <div className="absolute bottom-full left-0 mb-2.5 hidden group-hover:block z-50 pointer-events-none">
                    <div className="bg-[#1C1917] border border-[#38342F] rounded-xl p-3 shadow-dark-editorial text-xs font-mono w-64 space-y-2 text-[#FAF7F2]">
                      <div className="flex items-center justify-between pb-1.5 border-b border-[#2D2924] text-[10px] uppercase tracking-wider text-stone-light">
                        <span>Context Usage</span>
                        <span style={{ color: contextUsage.statusHex }} className="font-semibold">
                          {contextUsage.percentage}% Used
                        </span>
                      </div>
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-stone">System Persona:</span>
                          <span className="font-medium text-[#FAF7F2]">~{formatTokens(contextUsage.systemTokens)} tok</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-stone">Active History:</span>
                          <span className="font-medium text-[#FAF7F2]">~{formatTokens(contextUsage.historyTokens)} tok</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-stone">Current Draft:</span>
                          <span className="font-medium text-terracotta">~{formatTokens(contextUsage.draftTokens)} tok</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-[#2D2924]">
                          <span className="text-stone">Remaining:</span>
                          <span className="font-medium text-sage">~{formatTokens(contextUsage.remainingTokens)} tok</span>
                        </div>
                      </div>
                      <div className="pt-1.5 text-[10px] text-stone flex justify-between border-t border-[#2D2924]">
                        <span>Budget:</span>
                        <span className="text-stone-light font-medium">
                          {formatTokens(contextUsage.effectiveBudget)} ({parameters?.contextBudget === 'max' || !parameters?.contextBudget ? 'Max Model' : 'Custom'})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Attach File Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream-100 dark:bg-[#201D1A] hover:bg-cream-200 dark:hover:bg-[#282420] text-stone dark:text-stone-light hover:text-terracotta border border-cream-400 dark:border-[#38342F] text-[11px] font-mono transition-colors cursor-pointer"
                title="Attach code or text documents (.js, .py, .md, .json, .csv, etc.)"
              >
                <Paperclip className="w-3.5 h-3.5 text-terracotta" />
                <span className="hidden sm:inline">File</span>
              </button>

              {/* Attach Image Button */}
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream-100 dark:bg-[#201D1A] hover:bg-cream-200 dark:hover:bg-[#282420] text-stone dark:text-stone-light hover:text-terracotta border border-cream-400 dark:border-[#38342F] text-[11px] font-mono transition-colors cursor-pointer"
                title="Attach images (.png, .jpg, .webp) for Vision analysis"
              >
                <ImageIcon className="w-3.5 h-3.5 text-terracotta" />
                <span className="hidden sm:inline">Image</span>
              </button>

              {/* System Prompt Indicator */}
              <button
                type="button"
                onClick={() => onOpenSidebarTab('system')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors ${
                  systemPrompt.trim()
                    ? 'bg-terracotta/10 text-terracotta border-terracotta/30'
                    : 'bg-cream-100 dark:bg-[#282420] text-stone dark:text-stone-light border-cream-400 dark:border-[#38342F] hover:bg-cream-200 dark:hover:bg-[#322D28]'
                }`}
                title="Configure System Persona"
              >
                <Terminal className="w-3 h-3" />
                <span className="hidden sm:inline">System</span>
              </button>

              {/* Parameters Indicator */}
              <button
                type="button"
                onClick={() => onOpenSidebarTab('parameters')}
                className="flex items-center gap-1 px-2 py-1 rounded-full bg-cream-100 dark:bg-[#282420] text-stone dark:text-stone-light hover:text-espresso dark:hover:text-white border border-cream-400 dark:border-[#38342F] text-[11px] font-mono hover:bg-cream-200 dark:hover:bg-[#322D28] transition-colors"
                title="Configure Parameters"
              >
                <SlidersHorizontal className="w-3 h-3" />
              </button>

              {/* New Chat Quick Button in Input Toolbar */}
              {onNewChat && hasOutput && (
                <button
                  type="button"
                  onClick={onNewChat}
                  className="flex items-center gap-1 px-2 py-1 rounded-full bg-cream-100 dark:bg-[#201D1A] text-stone dark:text-stone-light hover:text-terracotta border border-cream-400 dark:border-[#38342F] text-[11px] font-mono hover:bg-cream-200 dark:hover:bg-[#322D28] transition-colors cursor-pointer"
                  title="Start a new chat session"
                >
                  <SquarePen className="w-3 h-3" />
                  <span className="hidden sm:inline">New</span>
                </button>
              )}

              {/* One-Click Compact Context Action */}
              {hasOutput && chatHistory.length >= 2 && onCompactContext && (
                <button
                  type="button"
                  onClick={onCompactContext}
                  disabled={isCompacting || isStreaming}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream-100 dark:bg-[#201D1A] hover:bg-cream-200 dark:hover:bg-[#2A2622] text-stone dark:text-stone-light hover:text-terracotta border border-cream-400 dark:border-[#38342F] text-[11px] font-mono transition-all cursor-pointer disabled:opacity-40"
                  title="Compact conversation into high-density memory block (Summarize active history)"
                >
                  <Minimize2 className={`w-3 h-3 ${isCompacting ? 'animate-spin text-terracotta' : 'text-terracotta'}`} />
                  <span className="hidden sm:inline">{isCompacting ? 'Compacting...' : 'Compact'}</span>
                </button>
              )}

              {(prompt.trim() || attachedFiles.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setPrompt('');
                    setAttachedFiles([]);
                  }}
                  className="p-1 rounded-full text-stone hover:text-terracotta cursor-pointer"
                  title="Clear prompt and attachments"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Right Execution Button & Auto Model Pill */}
            <div className="flex items-center gap-2">
              {/* Dynamic Auto-Route Indicator Pill */}
              {selectedModel === 'auto' && activeRoutedModel && (
                <div
                  className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#181614] border border-[#332F2A] text-[10px] font-mono text-stone-light"
                  title={`Auto-selected for this input: ${activeRoutedModel.name}`}
                >
                  <Zap className="w-3 h-3 text-terracotta fill-terracotta/20 animate-pulse" />
                  <span className="text-terracotta font-medium">{activeRoutedModel.badge}</span>
                </div>
              )}

              <span className="text-[10px] font-mono text-stone dark:text-stone-light hidden sm:inline">
                {analysis?.metrics?.approxTokens || 0} tokens
              </span>

              {isStreaming ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={onStopInference}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-espresso dark:bg-[#FAF7F2] hover:bg-espresso-soft text-white dark:text-espresso text-xs font-sans font-medium shadow-editorial transition-all cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current text-terracotta" />
                  <span>Stop</span>
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onRunInference()}
                  disabled={!prompt.trim() && attachedFiles.length === 0}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-terracotta hover:bg-terracotta-hover text-white text-xs font-sans font-medium shadow-editorial transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Run</span>
                </motion.button>
              )}
            </div>

          </div>

        </div>
      </div>

    </div>
  );
}
