/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SAMPLE_PRESETS, SampleMetadataPreset } from '../utils/analyzer';
import { Sparkles, Camera, Image, ShieldCheck, AlertTriangle } from 'lucide-react';

interface SampleSelectorProps {
  onSelectSample: (preset: SampleMetadataPreset) => void;
  activeId?: string;
}

export default function SampleSelector({ onSelectSample, activeId }: SampleSelectorProps) {

  const getPresetIcon = (id: string) => {
    switch (id) {
      case 'camera-orig':
        return <Camera className="w-3.5 h-3.5 text-emerald-400" />;
      case 'c2pa-signed':
        return <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />;
      case 'ai-midjourney':
        return <Sparkles className="w-3.5 h-3.5 text-red-400" />;
      case 'edited-photo':
        return <Image className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <AlertTriangle className="w-3.5 h-3.5 text-gray-400" />;
    }
  };

  const getScoreBadgeColor = (score: number) => {
    if (score >= 70) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (score >= 40) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    return 'text-red-400 border-red-500/30 bg-red-500/10';
  };

  return (
    <div className="bg-[#12161a] border border-[#23272d] rounded-xl p-5">
      <h3 className="text-xs font-mono font-bold tracking-wider text-gray-400 uppercase mb-4 flex items-center gap-2">
        <span>●</span> Amostras para Simulação Rápida
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {SAMPLE_PRESETS.map((preset) => {
          const isActive = activeId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => onSelectSample(preset)}
              className={`flex flex-col text-left p-3 rounded-lg border transition-all duration-300 relative group overflow-hidden cursor-pointer ${
                isActive 
                  ? 'border-[#e0a44c] bg-amber-500/[0.04] shadow-amber-500/5' 
                  : 'border-[#1e2329] bg-[#0d1013] hover:border-[#30373f] hover:bg-[#12161a]'
              }`}
            >
              {/* Image Preview Thumbnail */}
              <div className="w-full h-20 rounded-md overflow-hidden mb-2.5 relative bg-[#161a1f] border border-[#1e2329]">
                <img 
                  src={preset.previewUrl} 
                  alt={preset.name}
                  className="w-full h-full object-cover grayscale opacity-60 group-hover:scale-105 group-hover:opacity-80 group-hover:grayscale-0 transition-all duration-500"
                  referrerPolicy="no-referrer"
                />
                
                {/* Overlay Icon */}
                <div className="absolute top-1.5 right-1.5 p-1 rounded bg-[#0d0f12]/80 border border-[#23272d]">
                  {getPresetIcon(preset.id)}
                </div>
              </div>

              {/* Text metadata */}
              <h4 className="text-xs font-mono font-bold text-gray-200 line-clamp-1 mb-1">
                {preset.name}
              </h4>
              <p className="text-[10px] text-gray-400 line-clamp-2 leading-relaxed mb-3">
                {preset.description}
              </p>

              {/* Status footer badge */}
              <div className="mt-auto flex items-center justify-between pt-2 border-t border-[#1e2329]">
                <span className="text-[9px] font-mono text-gray-500">LASTRO</span>
                <span className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${getScoreBadgeColor(preset.verdict.score)}`}>
                  {preset.verdict.score}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
