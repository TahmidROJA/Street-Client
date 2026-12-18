import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Send, Terminal, Trash2, X } from 'lucide-react';
import { ConsoleLog } from '../types/launcher';

interface ConsoleDrawerProps {
  open: boolean;
  onClose: () => void;
  logs: ConsoleLog[];
  onClearLogs: () => void;
  onCommand: (cmd: string) => void;
}

const LEVEL_COLORS: Record<ConsoleLog['level'], string> = {
  INFO: 'text-zinc-300',
  JAVA: 'text-sky-400',
  SYNC: 'text-emerald-400',
  WARN: 'text-amber-400',
  ERROR: 'text-red-400',
  GAME: 'text-white',
};

export const ConsoleDrawer: React.FC<ConsoleDrawerProps> = ({
  open,
  onClose,
  logs,
  onClearLogs,
  onCommand,
}) => {
  const [filter, setFilter] = useState<'ALL' | ConsoleLog['level']>('ALL');
  const [commandInput, setCommandInput] = useState('');
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const visibleLogs = filter === 'ALL' ? logs : logs.filter((l) => l.level === filter);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, visibleLogs.length]);

  const handleCopy = () => {
    const text = visibleLogs.map((l) => `[${l.timestamp}] [${l.level}] ${l.message}`).join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed) return;
    onCommand(trimmed);
    setCommandInput('');
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50"
          />
          <motion.section
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            aria-label="Street Client Console"
            className="fixed inset-x-4 bottom-4 h-[52vh] max-h-[480px] rounded-2xl bg-[#0c0c0f]/95 backdrop-blur-2xl border border-white/12 shadow-[0_-16px_60px_rgba(0,0,0,0.8)] z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <Terminal className="w-4 h-4 text-zinc-400" />
                <h2 className="text-sm font-semibold text-white">Runtime Console</h2>
                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                  {visibleLogs.length} lines
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-white/5 border border-white/8">
                  {(['ALL', 'JAVA', 'SYNC', 'GAME', 'WARN'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFilter(lvl)}
                      className={`px-2 py-1 text-[11px] font-mono rounded-md transition-colors ${
                        filter === lvl
                          ? 'bg-white/14 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-8 px-2.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-white/8 flex items-center gap-1.5 transition-colors"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClearLogs}
                  className="h-8 px-2.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-white/8 flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close console"
                  className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Log viewport */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 py-3 font-mono text-xs space-y-1.5 select-text"
            >
              {visibleLogs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-zinc-500">
                  No console entries yet. Type &quot;help&quot; below or launch a profile.
                </div>
              ) : (
                visibleLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="text-zinc-500 shrink-0 tabular-nums">[{log.timestamp}]</span>
                    <span
                      className={`shrink-0 w-12 font-semibold ${LEVEL_COLORS[log.level]}`}
                    >
                      [{log.level}]
                    </span>
                    <span className="text-zinc-200 break-words">{log.message}</span>
                  </div>
                ))
              )}
            </div>

            {/* Command input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 px-4 py-2.5 border-t border-white/8 bg-black/30"
            >
              <span className="font-mono text-xs text-zinc-500">&gt;</span>
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="Type command: help, java -version, status, launch, clear"
                className="flex-1 bg-transparent text-xs font-mono text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                className="h-7 px-3 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-medium text-white flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3 h-3" />
                <span>Run</span>
              </button>
            </form>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
};
