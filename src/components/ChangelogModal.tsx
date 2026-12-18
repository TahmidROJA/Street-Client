import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { MinecraftTarget } from '../types/launcher';

interface ChangelogModalProps {
  open: boolean;
  onClose: () => void;
  targets: MinecraftTarget[];
}

export const ChangelogModal: React.FC<ChangelogModalProps> = ({ open, onClose, targets }) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-2xl max-h-[80vh] rounded-2xl bg-[#111114] border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
              <div>
                <h2
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Street Client Release Changelog
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  On-demand loader JAR builds &amp; Adoptium Temurin runtime releases
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close changelog"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {targets.map((target) => (
                <div
                  key={target.id}
                  className="pb-6 border-b border-white/8 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-bold font-mono text-white">
                        {target.label}
                      </h3>
                      {target.isLatest && (
                        <span className="text-[11px] font-medium text-red-400">Latest</span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400 font-mono tabular-nums">
                      {target.releaseDate} · {target.javaLabel} · {target.gcProfile}
                    </div>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm text-zinc-300">
                    {target.changelog.map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="text-zinc-500 mt-0.5">—</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
