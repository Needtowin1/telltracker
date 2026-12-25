import { KeyRound, ShieldCheck, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { AI_PROVIDER_META, AiConfig, AiProvider } from '../core/aiBrief.ts';

interface AiKeyModalProps {
  open: boolean;
  config: AiConfig | null;
  onSave: (cfg: AiConfig | null) => void;
  onClose: () => void;
}

const PROVIDERS: AiProvider[] = ['adaption', 'gemini', 'openai', 'anthropic'];

export const AiKeyModal: React.FC<AiKeyModalProps> = ({ open, config, onSave, onClose }) => {
  const [provider, setProvider] = useState<AiProvider>(config?.provider ?? 'gemini');
  const [apiKey, setApiKey] = useState<string>(config?.apiKey ?? '');
  const [model, setModel] = useState<string>(config?.model ?? '');

  if (!open) return null;

  const meta = AI_PROVIDER_META[provider];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      onSave(null);
    } else {
      onSave({
        provider,
        apiKey: apiKey.trim(),
        model: model.trim() || undefined,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071226]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-key-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-[4px] bg-[#eff4fc] text-[#151c28] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="navy-header flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#f06414] text-white">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 id="ai-key-title" className="font-display text-base font-black uppercase tracking-wide text-white">
                AI Coach Brief Key
              </h2>
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-sky-200">
                Optional BYO Key · sessionStorage only
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#4b5b73]">
              Provider
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PROVIDERS.map((p) => {
                const active = provider === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setProvider(p);
                      setModel('');
                    }}
                    className={`rounded-[3px] border-2 px-3 py-2 text-left transition ${
                      active
                        ? 'border-[#006ce0] bg-[#006ce0] text-white shadow'
                        : 'border-slate-200 bg-white text-[#151c28] hover:border-[#006ce0]/50'
                    }`}
                  >
                    <div className="font-display text-xs font-extrabold">{AI_PROVIDER_META[p].label}</div>
                    <div className={`font-mono text-[10px] ${active ? 'text-sky-100' : 'text-[#64748b]'}`}>
                      {AI_PROVIDER_META[p].defaultModel}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 font-mono text-[10px] text-[#4b5b73]">{meta.hint}</p>
          </div>

          <div>
            <label htmlFor="ai-key-input" className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#4b5b73]">
              API Key
            </label>
            <input
              id="ai-key-input"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={meta.placeholder}
              autoComplete="off"
              className="w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#151c28] placeholder:text-slate-400 focus:border-[#006ce0] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ai-model-input" className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#4b5b73]">
              Model Override (Optional)
            </label>
            <input
              id="ai-model-input"
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={meta.defaultModel}
              className="w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#151c28] placeholder:text-slate-400 focus:border-[#006ce0] focus:outline-none"
            />
          </div>

          <div className="flex items-start gap-2 rounded-[3px] border-l-4 border-emerald-500 bg-white px-3 py-2 text-[11.5px] font-semibold text-[#1e293b]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              TellTracker works 100% deterministically with zero key. Keys stay strictly in{' '}
              <code className="font-mono text-[#0052b4]">sessionStorage</code>.
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {config ? (
              <button
                type="button"
                onClick={() => {
                  onSave(null);
                  setApiKey('');
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-[3px] bg-rose-600 px-3 py-2 text-[11px] font-extrabold uppercase text-white transition hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[3px] border border-slate-300 bg-white px-4 py-2 text-[11px] font-extrabold uppercase text-[#151c28] transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[3px] bg-[#f06414] px-5 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white shadow transition hover:bg-[#ff7a1a]"
              >
                Save Key
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
