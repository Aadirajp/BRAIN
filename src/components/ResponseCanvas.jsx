import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  Sparkles,
  Zap,
  Clock,
  Gauge,
  Check,
  Copy,
  Download,
  Terminal,
  ChevronDown,
  ChevronUp,
  FileText,
  Radio,
  Share2
} from 'lucide-react';

// Code Block with Copy Feedback
function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-cream-400 bg-espresso text-cream-50 shadow-editorial-sm">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-espresso-soft border-b border-espresso-muted text-[11px] font-mono">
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

  // Split content by code blocks: ```lang ... ```
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-espresso text-sm leading-relaxed font-sans">
      {parts.map((part, index) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstLineEnd = part.indexOf('\n');
          const lang = part.slice(3, firstLineEnd).trim();
          const code = part.slice(firstLineEnd + 1, -3);
          return <CodeBlock key={index} code={code} language={lang} />;
        }

        // Process markdown text lines
        const lines = part.split('\n');
        return (
          <div key={index} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={lIdx} className="h-2" />;
              }

              // Heading 1
              if (line.startsWith('# ')) {
                return (
                  <h1 key={lIdx} className="font-serif text-2xl text-espresso font-normal pt-2 pb-1 border-b border-cream-400/60">
                    {line.slice(2)}
                  </h1>
                );
              }
              // Heading 2
              if (line.startsWith('## ')) {
                return (
                  <h2 key={lIdx} className="font-serif text-xl text-espresso font-normal pt-2">
                    {line.slice(3)}
                  </h2>
                );
              }
              // Heading 3
              if (line.startsWith('### ')) {
                return (
                  <h3 key={lIdx} className="font-mono text-xs font-bold uppercase tracking-wider text-terracotta pt-2">
                    {line.slice(4)}
                  </h3>
                );
              }
              // Blockquote
              if (line.startsWith('> ')) {
                return (
                  <blockquote key={lIdx} className="pl-3 border-l-2 border-terracotta text-stone italic text-xs my-1 bg-cream-200/40 py-1 rounded-r">
                    {line.slice(2)}
                  </blockquote>
                );
              }
              // Unordered List
              if (/^[-*]\s/.test(trimmed)) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-2 text-xs">
                    <span className="text-terracotta text-base leading-none">•</span>
                    <span>{parseInline(trimmed.replace(/^[-*]\s/, ''))}</span>
                  </div>
                );
              }
              // Ordered List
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
                <p key={lIdx} className="text-xs sm:text-sm text-espresso-soft leading-relaxed">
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

// Parse inline styles: `code`, **bold**, *italic*
function parseInline(text) {
  if (!text) return text;
  const segments = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return segments.map((seg, idx) => {
    if (seg.startsWith('`') && seg.endsWith('`')) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-cream-300 font-mono text-[11px] text-espresso border border-cream-400">
          {seg.slice(1, -1)}
        </code>
      );
    }
    if (seg.startsWith('**') && seg.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-espresso">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (seg.startsWith('*') && seg.endsWith('*')) {
      return (
        <em key={idx} className="italic text-stone-muted">
          {seg.slice(1, -1)}
        </em>
      );
    }
    return seg;
  });
}

export default function ResponseCanvas({
  response,
  reasoning,
  telemetry,
  isStreaming,
  selectedModel,
}) {
  const [copiedAll, setCopiedAll] = useState(false);
  const [reasoningOpen, setReasoningOpen] = useState(true);

  const handleCopyResponse = () => {
    if (!response) return;
    navigator.clipboard.writeText(response);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    if (!response) return;
    const blob = new Blob([response], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `groq-completion-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const hasOutput = Boolean(response || reasoning || isStreaming);

  return (
    <div className="bg-white border border-cream-400 rounded-2xl shadow-editorial overflow-hidden flex flex-col transition-all">
      {/* Response Header */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-cream-400/80 bg-cream-50/60">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-cream-200 border border-cream-300 text-espresso shadow-editorial-sm">
            <Radio className="w-3.5 h-3.5 text-terracotta" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-base text-espresso">
                Inference Stream Canvas
              </span>
              {isStreaming && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-terracotta/10 border border-terracotta/20 text-terracotta text-[10px] font-mono font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-terracotta pulse-amber"></span>
                  LPU Streaming
                </span>
              )}
            </div>
            <p className="text-[11px] font-mono text-stone">
              Model: <span className="text-espresso font-medium">{selectedModel}</span>
            </p>
          </div>
        </div>

        {/* Action icons */}
        {response && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyResponse}
              title="Copy response"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono rounded-lg bg-white border border-cream-400 text-espresso hover:bg-cream-200 transition-colors shadow-editorial-sm"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-sage" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAll ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              title="Download Markdown"
              className="p-1.5 text-xs rounded-lg bg-white border border-cream-400 text-stone hover:text-espresso hover:bg-cream-200 transition-colors shadow-editorial-sm"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Canvas Area */}
      <div className="p-4 sm:p-6 min-h-[260px] flex-1">
        {!hasOutput && (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-cream-400/80 rounded-xl bg-cream-50/40">
            <div className="w-12 h-12 rounded-2xl bg-cream-200 flex items-center justify-center text-stone mb-3 border border-cream-300 shadow-editorial-sm">
              <Zap className="w-5 h-5 text-terracotta/80" />
            </div>
            <h4 className="font-serif text-lg text-espresso mb-1">
              Canvas Awaiting Stream
            </h4>
            <p className="text-xs text-stone max-w-sm font-sans">
              Enter your prompt or choose an editorial preset above, then execute inference against the Groq LPU cluster.
            </p>
          </div>
        )}

        {/* Expandable Model Reasoning Trace (e.g. openai/gpt-oss-120b, DeepSeek R1) */}
        <AnimatePresence>
          {reasoning && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-4 rounded-xl border border-cream-400 bg-cream-50/90 shadow-editorial-sm overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setReasoningOpen(!reasoningOpen)}
                className="w-full flex items-center justify-between px-3.5 py-2 text-left bg-cream-200/70 border-b border-cream-300 text-xs font-mono font-medium text-espresso hover:bg-cream-300/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-terracotta" />
                  <span className="uppercase tracking-wider font-semibold text-[11px]">
                    Model Reasoning Trace
                  </span>
                  <span className="text-[10px] text-stone font-mono">
                    ({reasoning.length} chars thinking)
                  </span>
                </div>
                {reasoningOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-stone" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-stone" />
                )}
              </button>

              <AnimatePresence>
                {reasoningOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="p-3 text-xs font-mono text-stone-muted leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto bg-white/70"
                  >
                    {reasoning}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Response Output */}
        {response ? (
          <div className="min-h-[140px]">
            <FormattedMarkdown content={response} />
            {isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-terracotta animate-pulse align-middle" />
            )}
          </div>
        ) : isStreaming ? (
          <div className="flex items-center gap-3 py-8 text-stone font-mono text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-terracotta pulse-amber"></span>
            <span>Allocating LPU tensor cores & waiting for first token...</span>
          </div>
        ) : null}
      </div>

      {/* Refined Bottom Telemetry Strip */}
      <div className="border-t border-cream-400 bg-cream-200/70 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-stone">
          
          {/* TTFT */}
          <div className="flex items-center gap-1.5" title="Time To First Token">
            <Clock className="w-3.5 h-3.5 text-stone-light" />
            <span>TTFT:</span>
            <span className="font-semibold text-espresso">
              {telemetry?.ttftMs ? `${telemetry.ttftMs} ms` : '—'}
            </span>
          </div>

          {/* Speed */}
          <div className="flex items-center gap-1.5" title="Inference Generation Velocity">
            <Gauge className="w-3.5 h-3.5 text-terracotta" />
            <span>Speed:</span>
            <span className="font-semibold text-terracotta">
              {telemetry?.speedTokPerSec ? `${telemetry.speedTokPerSec} tok/s` : '—'}
            </span>
          </div>

          {/* Prompt Tokens */}
          <div className="flex items-center gap-1.5" title="Prompt Tokens Processed">
            <span>Prompt:</span>
            <span className="font-semibold text-espresso">
              {telemetry?.promptTokens ?? '—'}
            </span>
          </div>

          {/* Completion Tokens */}
          <div className="flex items-center gap-1.5" title="Completion Tokens Generated">
            <span>Tokens:</span>
            <span className="font-semibold text-espresso">
              {telemetry?.completionTokens ?? '—'}
            </span>
          </div>

          {/* Total Latency */}
          <div className="hidden md:flex items-center gap-1.5" title="Total Inference Latency">
            <span>Latency:</span>
            <span className="font-semibold text-espresso">
              {telemetry?.totalTimeMs ? `${telemetry.totalTimeMs} ms` : '—'}
            </span>
          </div>
        </div>

        <div className="text-[11px] text-stone font-mono">
          Powered by Groq LPUs
        </div>
      </div>
    </div>
  );
}
