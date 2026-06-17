/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MetadataSignal } from '../types';
import { Check, X, ShieldCheck, ShieldAlert, BadgePlus, BadgeMinus } from 'lucide-react';

interface SignalChecklistProps {
  signals: MetadataSignal[];
  score: number;
}

export default function SignalChecklist({ signals, score }: SignalChecklistProps) {
  return (
    <div className="bg-[#12161a] border border-[#23272d] rounded-xl p-6 relative">
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#23272d]">
        <div>
          <h3 className="text-sm font-mono tracking-wider text-[#e0a44c] uppercase font-bold">
            Cadeia de Evidências
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Fatores ponderados para reconstruir o nível de rastro humano.
          </p>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 block">
            Base Inicial
          </span>
          <span className="text-sm font-mono font-bold text-gray-300">
            50 pontos (Neutro)
          </span>
        </div>
      </div>

      <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
        {signals.map((sig) => {
          const isPositive = sig.type === 'positive';
          const pointsString = sig.points > 0 ? `+${sig.points}` : `${sig.points}`;
          
          return (
            <div 
              key={sig.id}
              className={`p-3.5 rounded-lg border transition-all duration-300 ${
                sig.triggered 
                  ? sig.points > 0
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-gray-100 hover:border-emerald-500/30'
                    : 'bg-red-500/5 border-red-500/20 text-gray-100 hover:border-red-500/30'
                  : 'bg-transparent border-[#1e2329] opacity-40 hover:opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex gap-2.5 items-start">
                  <div className="mt-0.5">
                    {sig.triggered ? (
                      isPositive ? (
                        <div className="flex items-center justify-center w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <div className="flex items-center justify-center w-5 h-5 rounded-md bg-red-500/10 text-red-400 border border-red-500/30">
                          <X className="w-3.5 h-3.5" />
                        </div>
                      )
                    ) : (
                      <div className="flex items-center justify-center w-5 h-5 rounded-md bg-[#1b2026] text-gray-500 border border-[#23272d]">
                        <span className="text-[9px] font-mono">—</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-mono font-semibold tracking-wide flex items-center gap-1.5">
                      {sig.title}
                      {sig.triggered && (
                        <span 
                          className={`text-[9px] font-mono px-1 rounded uppercase tracking-wider ${
                            isPositive 
                              ? 'bg-emerald-500/10 text-emerald-400' 
                              : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          Ativado
                        </span>
                      )}
                    </h4>
                    <p className="text-xs text-gray-400 mt-1 font-sans leading-relaxed">
                      {sig.description}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span 
                    className={`font-mono text-xs font-bold px-2 py-0.5 rounded-sm ${
                      sig.triggered
                        ? isPositive
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                        : 'bg-[#1b2026] text-gray-500'
                    }`}
                  >
                    {pointsString}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
