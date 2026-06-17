/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ParsedImageMeta } from '../types';
import { formatBytes, formatDateBR } from '../utils/analyzer';
import { 
  File, 
  Settings, 
  Map, 
  HardDrive, 
  Info, 
  Eye, 
  Fingerprint, 
  Laptop 
} from 'lucide-react';
import { useState } from 'react';

interface MetadataPanelProps {
  meta: ParsedImageMeta;
}

export default function MetadataPanel({ meta }: MetadataPanelProps) {
  const [showRaw, setShowRaw] = useState(false);

  // Geographic link if latitude longitude exist
  const mapsUrl = meta.latitude !== undefined && meta.longitude !== undefined
    ? `https://www.google.com/maps/search/?api=1&query=${meta.latitude},${meta.longitude}`
    : null;

  return (
    <div className="bg-[#12161a] border border-[#23272d] rounded-xl p-6 relative">
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#23272d]">
        <div className="flex items-center gap-2">
          <Fingerprint className="w-5 h-5 text-[#e0a44c]" />
          <div>
            <h3 className="text-sm font-mono tracking-wider text-[#e0a44c] uppercase font-bold">
              Ficha de Laboratório Analítico
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              Fósseis de metadados interpretados a partir do cabeçalho binário.
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowRaw(!showRaw)}
          className="text-[11px] font-mono px-2.5 py-1 rounded border border-[#23272d] bg-[#161a1f] hover:bg-[#1e2329] hover:border-gray-500 transition-all text-gray-400 hover:text-gray-200"
        >
          {showRaw ? 'Ver Ficha' : 'Ver Metadados Brutos'}
        </button>
      </div>

      {!showRaw ? (
        <div className="space-y-6">
          {/* File details */}
          <div>
            <div className="text-[10px] font-mono tracking-wider text-gray-500 uppercase mb-2 flex items-center gap-1.5 border-b border-[#1b2026] pb-1">
              <HardDrive className="w-3.5 h-3.5 text-[#e0a44c]" />
              Dados do Volume
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg">
                <span className="text-[9px] font-mono text-gray-500 uppercase block">Nome Físico</span>
                <span className="text-xs font-mono font-bold text-gray-300 break-all select-all">{meta.fileName}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg">
                  <span className="text-[9px] font-mono text-gray-500 uppercase block">Dimensão</span>
                  <span className="text-xs font-mono font-bold text-gray-300">{formatBytes(meta.fileSize)}</span>
                </div>
                <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg">
                  <span className="text-[9px] font-mono text-gray-500 uppercase block">Formato</span>
                  <span className="text-xs font-mono font-bold text-gray-300 uppercase">{meta.fileType}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sensor specs */}
          <div>
            <div className="text-[10px] font-mono tracking-wider text-gray-500 uppercase mb-2 flex items-center gap-1.5 border-b border-[#1b2026] pb-1">
              <Laptop className="w-3.5 h-3.5 text-[#e0a44c]" />
              Sensoriamento Óptico
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg">
                <span className="text-[9px] font-mono text-gray-500 uppercase block">Fabricante / Equipamento</span>
                <span className="text-xs font-mono font-bold text-gray-300">
                  {meta.make || meta.model ? `${meta.make || ''} ${meta.model || ''}`.trim() : 'NÃO DECLARADO'}
                </span>
              </div>
              <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg">
                <span className="text-[9px] font-mono text-gray-500 uppercase block">Captura Original</span>
                <span className="text-xs font-mono font-bold text-gray-300">
                  {meta.dateTimeOriginal || meta.createDate ? formatDateBR(meta.dateTimeOriginal || meta.createDate) : 'INEXISTENTE'}
                </span>
              </div>
            </div>
          </div>

          {/* Optics and Software */}
          <div>
            <div className="text-[10px] font-mono tracking-wider text-gray-500 uppercase mb-2 flex items-center gap-1.5 border-b border-[#1b2026] pb-1">
              <Settings className="w-3.5 h-3.5 text-[#e0a44c]" />
              Laboratório Digital e Óptica
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg">
                <span className="text-[9px] font-mono text-gray-500 uppercase block">Conjunto de Lentes</span>
                <span className="text-xs font-mono font-bold text-gray-300 line-clamp-2">
                  {meta.lensModel || 'NENHUMA LENTE CADASTRADA'}
                </span>
              </div>
              <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg">
                <span className="text-[9px] font-mono text-gray-500 uppercase block">Assinatura de Software</span>
                <span className="text-xs font-mono font-bold text-gray-300 break-all">
                  {meta.software || 'NÃO CODIFICADO'}
                </span>
              </div>
            </div>
          </div>

          {/* Location and C2PA */}
          <div>
            <div className="text-[10px] font-mono tracking-wider text-gray-500 uppercase mb-2 flex items-center gap-1.5 border-b border-[#1b2026] pb-1">
              <Map className="w-3.5 h-3.5 text-[#e0a44c]" />
              Proveniência e Espaço
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg flex justify-between items-center group">
                <div>
                  <span className="text-[9px] font-mono text-gray-500 uppercase block">Ponto Espacial (GPS)</span>
                  <span className="text-xs font-mono font-bold text-gray-300">
                    {mapsUrl ? `${meta.latitude?.toFixed(5)}, ${meta.longitude?.toFixed(5)}` : 'AUSENTE'}
                  </span>
                </div>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] font-mono text-amber-400 hover:text-amber-300 border border-amber-500/30 px-2 py-1 rounded bg-amber-500/5 hover:bg-amber-500/10 transition-colors"
                  >
                    Ver Mapa
                  </a>
                )}
              </div>
              <div className="bg-[#0d1013] border border-[#1e2329] p-3 rounded-lg flex items-center justify-between">
                <div>
                  <span className="text-[9px] font-mono text-gray-500 uppercase block">Content Credentials C2PA</span>
                  <span className="text-xs font-mono font-bold text-gray-300 uppercase">
                    {meta.hasC2pa ? 'Marcadores Encontrados' : 'Inexistente'}
                  </span>
                </div>
                <div className={`w-3 h-3 rounded-full ${meta.hasC2pa ? 'bg-emerald-500 animate-pulse' : 'bg-gray-600'}`}></div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 bg-[#0d1013] border border-[#1e2329] rounded-lg">
            <span className="text-[10px] font-mono text-gray-400 block mb-2 uppercase tracking-wide">
              Dump de Cabeçalhos Parseados (Dicionário Exif/Xmp)
            </span>
            {meta.allRawData ? (
              <pre className="text-[10px] font-mono leading-relaxed max-h-[360px] overflow-y-auto text-amber-200 bg-[#07090b] p-4 rounded-md border border-[#1b2026] select-all scrollbar-thin">
                {JSON.stringify(meta.allRawData, (key, value) => {
                  // Eliminate massive typed buffers from raw view
                  if (typeof value === 'object' && value?.constructor === Uint8Array) {
                    return `[Buffer Binário: ${value.length} bytes]`;
                  }
                  return value;
                }, 2)}
              </pre>
            ) : (
              <div className="text-xs font-mono text-gray-500 text-center py-6">
                Nenhum dicionário de metadados interpretável capturado.
              </div>
            )}
          </div>
          <p className="text-[10px] font-mono text-gray-500">
            * Nota: O dump acima exibe os cabeçalhos interpretados localmente pelo motor Javascript EXIFR no ecossistema do navegador.
          </p>
        </div>
      )}
    </div>
  );
}
