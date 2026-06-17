/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TimelineEvent } from '../types';
import { 
  FileCode, 
  Camera, 
  MapPin, 
  Cpu, 
  Edit3, 
  Search, 
  ShieldCheck, 
  Clock 
} from 'lucide-react';

interface TimelineProps {
  events: TimelineEvent[];
}

export default function Timeline({ events }: TimelineProps) {
  // Sort double-check
  const sortedEvents = [...events].sort((a, b) => a.timestamp - b.timestamp);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'file':
        return <FileCode className="w-4 h-4 text-sky-400" />;
      case 'device':
        return <Camera className="w-4 h-4 text-amber-400" />;
      case 'gps':
        return <MapPin className="w-4 h-4 text-emerald-400" />;
      case 'synthetic':
        return <Cpu className="w-4 h-4 text-red-400" />;
      case 'editor':
        return <Edit3 className="w-4 h-4 text-purple-400" />;
      case 'provenance':
        return <ShieldCheck className="w-4 h-4 text-green-400" />;
      default:
        return <Search className="w-4 h-4 text-[#e0a44c]" />;
    }
  };

  const getCategoryBorderColor = (category: string) => {
    switch (category) {
      case 'file': return 'border-sky-500/30 bg-sky-950/20';
      case 'device': return 'border-amber-500/30 bg-amber-950/20';
      case 'gps': return 'border-emerald-500/30 bg-emerald-950/20';
      case 'synthetic': return 'border-red-500/30 bg-red-950/20';
      case 'editor': return 'border-purple-500/30 bg-purple-950/20';
      case 'provenance': return 'border-emerald-400/30 bg-emerald-950/30';
      default: return 'border-amber-500/30 bg-amber-950/10';
    }
  };

  return (
    <div className="bg-[#12161a] border border-[#23272d] rounded-xl p-6 relative">
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-[#23272d]">
        <Clock className="w-5 h-5 text-[#e0a44c]" />
        <div>
          <h3 className="text-sm font-mono tracking-wider text-[#e0a44c] uppercase font-bold">
            Rastro Histórico (Linha do Tempo)
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Eventos e assinaturas sequenciadas cronologicamente a partir do binário.
          </p>
        </div>
      </div>

      <div className="relative pl-6 ml-3 border-l border-[#23272d] space-y-6 pt-2">
        {sortedEvents.map((ev, index) => (
          <div key={ev.id} className="relative group">
            {/* Timeline Circle Node */}
            <div className={`absolute -left-[35px] top-0.5 w-6.5 h-6.5 rounded-full border flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${getCategoryBorderColor(ev.category)} shadow-md`}>
              {getCategoryIcon(ev.category)}
            </div>

            {/* Event Inner Box */}
            <div className="bg-[#0d1013] border border-[#1e2329] rounded-lg p-4 group-hover:border-[#30373f] transition-colors duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                <span className="text-[10px] font-mono tracking-wider text-gray-400 bg-[#161a1f] px-2 py-0.5 rounded border border-[#23272d] w-fit">
                  {ev.date}
                </span>
                <span className="text-[9px] font-mono text-gray-500">
                  Fonte: <strong className="text-gray-400">{ev.source}</strong>
                </span>
              </div>
              
              <h4 className="text-xs font-mono font-bold text-gray-200 uppercase tracking-wide">
                {ev.title}
              </h4>
              
              <p className="text-xs text-gray-400 mt-1.5 font-sans leading-relaxed">
                {ev.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
