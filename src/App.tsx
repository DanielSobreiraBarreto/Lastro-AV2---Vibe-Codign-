/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileUp, 
  AlertTriangle, 
  RefreshCw, 
  HelpCircle, 
  ShieldAlert, 
  Sparkles, 
  Info, 
  ArrowRight,
  Fingerprint
} from 'lucide-react';

import { ParsedImageMeta, MetadataSignal, TimelineEvent, AnalysisVerdict } from './types';
import { analyzeFile, SAMPLE_PRESETS, SampleMetadataPreset, formatBytes } from './utils/analyzer';

// Subcomponents
import CircularProgress from './components/CircularProgress';
import MetadataPanel from './components/MetadataPanel';
import SignalChecklist from './components/SignalChecklist';
import Timeline from './components/Timeline';
import SampleSelector from './components/SampleSelector';

export default function App() {
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // App state
  const [meta, setMeta] = useState<ParsedImageMeta | null>(null);
  const [signals, setSignals] = useState<MetadataSignal[] | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[] | null>(null);
  const [verdict, setVerdict] = useState<AnalysisVerdict | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle Drag Events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setErrorMsg(null);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      processUploadedFile(file);
    }
  };

  // Browse file button trigger
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      processUploadedFile(file);
    }
  };

  // Run metadata extraction on uploaded file
  const processUploadedFile = async (file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/heic', 'image/tiff', 'image/jpg'];
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    // Check type or extension
    const isValidExtension = ['jpg', 'jpeg', 'png', 'heic', 'tiff'].includes(fileExtension || '');
    const isValidMime = validTypes.includes(file.type);

    if (!isValidMime && !isValidExtension) {
      setErrorMsg('Formato não suportado. Carregue uma imagem do tipo JPG, PNG, HEIC ou TIFF.');
      return;
    }

    setIsAnalyzing(true);
    setActivePresetId(undefined);

    try {
      // Analyze file asynchronously (binary scan & EXIF extract)
      const data = await analyzeFile(file);
      
      // Create local URL for preview rendering
      const localUrl = URL.createObjectURL(file);
      
      setMeta(data.meta);
      setSignals(data.signals);
      setTimeline(data.timeline);
      setVerdict(data.verdict);
      setImageSrc(localUrl);
    } catch (e: any) {
      console.error(e);
      setErrorMsg('Falha ao processar os metadados do arquivo. Pode estar corrompido ou sem permissões de leitura.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Preset Selection handling
  const handlePresetSelect = (preset: SampleMetadataPreset) => {
    setErrorMsg(null);
    setIsAnalyzing(true);
    
    // Simulated small delay for premium retro scanning feeling
    setTimeout(() => {
      setMeta(preset.meta);
      setSignals(preset.signals);
      setTimeline(preset.timeline);
      setVerdict(preset.verdict);
      setImageSrc(preset.previewUrl);
      setActivePresetId(preset.id);
      setIsAnalyzing(false);
    }, 600);
  };

  // Reset Analyzer state
  const handleReset = () => {
    setMeta(null);
    setSignals(null);
    setTimeline(null);
    setVerdict(null);
    setImageSrc(null);
    setActivePresetId(undefined);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div id="lastro_app" className="min-h-screen bg-[#0d0f12] text-[#e9e6df] font-sans selection:bg-[#e0a44c]/30 selection:text-white pb-16">
      
      {/* Decorative Matrix Static Backdrop */}
      <div className="absolute inset-x-0 top-0 h-[500px] bg-gradient-to-b from-amber-500/[0.03] to-transparent pointer-events-none"></div>

      {/* Main Header navigation */}
      <header className="border-b border-[#1e2329] bg-[#0d0f12]/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded border border-amber-500/20 bg-amber-500/5">
              <span className="font-mono text-xs font-bold text-[#e0a44c]">L</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-mono tracking-wider font-bold">
                  LASTRO<span className="text-[#e0a44c]">.</span>
                </h1>
                <span className="text-[9px] font-mono select-none px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-widest leading-none">
                  v1.2 // Humano
                </span>
              </div>
              <p className="text-[10px] text-gray-400 font-mono uppercase tracking-wider">
                arquivo da internet humana
              </p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <span className="text-[10.5px] font-mono text-gray-500">TERMINAL DE PROVENIÊNCIA</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 pt-8">
        
        {/* Concept Introduction Box */}
        <div className="mb-8 border border-[#1e2329] rounded-xl p-6 bg-[#111418]/60 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/[0.01] rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
            <div className="space-y-2 max-w-3xl">
              <span className="text-[10px] font-mono text-[#e0a44c] tracking-widest uppercase font-bold flex items-center gap-1.5">
                <Fingerprint className="w-3.5 h-3.5" /> Manifesto de Verificação
              </span>
              <h2 className="text-lg sm:text-2xl font-mono font-bold tracking-tight text-gray-100 uppercase">
                A Reconstrução das Cadeias Fósseis Digitalizadas
              </h2>
              <p className="text-xs sm:text-sm text-gray-400 leading-relaxed font-sans">
                Em um horizonte saturado por mídias geradas de forma sintética inteligência artificial, o <strong className="text-gray-200">LASTRO</strong> restitui a história física dos arquivos. Nós não declaramos simplesmente se uma imagem é autêntica ou falsa. Nós reconstruímos sua trajetória digital — catalogando sensores ópticos, localização geográfica, compactações e assinaturas criptográficas de Content Credentials (C2PA) para projetar uma análise fidedigna.
              </p>
            </div>
            
            <div className="p-4 bg-[#161a1f] border border-[#23272d] rounded-lg w-full lg:w-fit flex items-center gap-3 shrink-0">
              <div className="p-2 border border-amber-500/20 bg-amber-500/5 text-amber-400 rounded">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-mono text-gray-500 block uppercase">ANÁLISE TOTALMENTE LOCAL</span>
                <span className="text-xs text-gray-300 font-bold">Sem tráfego de rede ou upload</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Screens Controller */}
        <AnimatePresence mode="wait">
          {!meta ? (
            // SCREEN 1: Uploader Dashboard and Preset Selector
            <motion.div
              key="uploader-screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="space-y-8"
            >
              {/* Main Dropper Zone */}
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all duration-300 relative overflow-hidden group ${
                  isDragging 
                    ? 'border-[#e0a44c] bg-amber-500/[0.02]' 
                    : 'border-[#1e2329] bg-[#0c0e11] hover:border-[#333b45] hover:bg-[#0f1216]'
                }`}
              >
                {/* Visual Laser/Grid Decor */}
                <div className="absolute inset-0 opacity-[0.015] bg-[radial-gradient(circle_at_center,_#e0a44c_1px,_transparent_1px)] bg-[size:16px_16px]"></div>
                
                <input 
                  type="file"
                  id="image-file-input"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".jpg,.jpeg,.png,.heic,.tiff"
                  className="hidden"
                />

                <div className="max-w-md mx-auto flex flex-col items-center relative z-10">
                  <div className={`w-14 h-14 rounded-full border flex items-center justify-center mb-5 transition-transform duration-500 group-hover:scale-110 ${
                    isDragging 
                      ? 'border-[#e0a44c] bg-[#e0a44c]/10 text-[#e0a44c]' 
                      : 'border-[#23272d] bg-[#12161a] text-gray-400'
                  }`}>
                    {isDragging ? (
                      <RefreshCw className="w-6 h-6 animate-spin" />
                    ) : (
                      <Upload className="w-6 h-6 text-gray-300" />
                    )}
                  </div>

                  <h3 className="text-sm font-mono tracking-wider font-bold text-gray-200 uppercase mb-2">
                    Arraste sua imagem ou clique para minerar
                  </h3>
                  
                  <p className="text-xs text-gray-400 leading-relaxed mb-6 font-sans">
                    Formato de arquivo aceito: <strong className="text-gray-300 font-mono">JPG, PNG, HEIC, TIFF</strong>. A leitura de sensoriamento, metadados geométricos e assinaturas criptográficas será efetuada 100% no próprio navegador.
                  </p>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isAnalyzing}
                    className="cursor-pointer flex items-center gap-2 px-6 py-2.5 rounded-md border border-[#e0a44c] bg-[#e0a44c] hover:bg-[#c98e3b] text-[#0d0f12] font-mono font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/5 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    Selecionar Imagem Física
                  </button>

                  {errorMsg && (
                    <div className="mt-4 flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg animate-shake font-mono">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Sample Selector presets grid */}
              <SampleSelector onSelectSample={handlePresetSelect} activeId={activePresetId} />
              
              {/* General Technical Advice */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
                <div className="p-5 border border-[#1e2329] bg-[#12161a]/40 rounded-xl space-y-2">
                  <h4 className="text-xs font-mono font-bold text-[#e0a44c] uppercase flex items-center gap-1.5">
                    <Info className="w-4 h-4" /> EXIF & XMP (Metadados Reais)
                  </h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    A especificação EXIF (Exchangeable Image File Format) armazena propriedades físicas de captura inseridas diretamente pelo chip da câmera. Nosso sistema desempacota esses sementes de dados para checar se houve recompactação ou modificação por ferramentas terceiras.
                  </p>
                </div>
                <div className="p-5 border border-[#1e2329] bg-[#12161a]/40 rounded-xl space-y-2">
                  <h4 className="text-xs font-mono font-bold text-[#e0a44c] uppercase flex items-center gap-1.5">
                    <Fingerprint className="w-4 h-4" /> Content Credentials (C2PA)
                  </h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Nossa tecnologia vasculha bit a bit a estrutura digital do arquivo em busca de cabeçalhos criptográficos definidos pela Coalition for Content Provenance and Authenticity (C2PA). Eles gravam uma cadeia confiável e inalterável de autoria intelectual.
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            // SCREEN 2: METADATA TRAIL / VERDICT SCREEN
            <motion.div
              key="verdict-screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="space-y-6"
            >
              {/* Back CTA Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#1e2329]">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-xs font-mono text-gray-400">
                    ANÁLISE DE PROVENIÊNCIA <strong className="text-gray-300">CONCLUÍDA</strong>
                  </span>
                </div>
                <button
                  onClick={handleReset}
                  className="cursor-pointer flex items-center gap-1.5 text-xs font-mono px-4 py-2 rounded-md border border-[#23272d] bg-[#12161a] hover:bg-[#1e2329] hover:border-amber-500/30 text-gray-300 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Analisar outro arquivo
                </button>
              </div>

              {/* Sample slider shortcut if user wishes to pivot */}
              <SampleSelector onSelectSample={handlePresetSelect} activeId={activePresetId} />

              {/* Core Verification Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Column LEFT: Interactive Image Preview & Ring Gauge (Span 5) */}
                <div className="lg:col-span-5 space-y-6">
                  
                  {/* Thumbnail and Title display */}
                  <div className="bg-[#12161a] border border-[#23272d] rounded-xl p-5 space-y-4">
                    <span className="text-[10px] font-mono text-gray-500 uppercase block tracking-wider">
                      ● Matriz Amostrada (Prévia)
                    </span>
                    <div className="aspect-video w-full rounded-lg overflow-hidden border border-[#1e2329] bg-[#0c0e11] relative">
                      {imageSrc ? (
                        <img 
                          src={imageSrc} 
                          alt="Ficheiro Analisado" 
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-mono text-gray-500">
                          Sem visualização
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="text-xs font-mono font-bold text-gray-200 uppercase truncate">
                        {meta.fileName}
                      </h3>
                      <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                        Tamanho original: <strong className="text-gray-300">{formatBytes(meta.fileSize)}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Ring Circular Progress Gauge */}
                  {verdict && (
                    <CircularProgress 
                      score={verdict.score} 
                      color={verdict.hexColor} 
                      label={verdict.label} 
                    />
                  )}

                  {/* Verdict narrative card */}
                  {verdict && (
                    <div 
                      className={`p-5 rounded-xl border relative overflow-hidden ${verdict.colorClass}`}
                    >
                      <h4 className="text-xs font-mono font-bold tracking-wider uppercase mb-2 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        Parecer de Salvaguarda
                      </h4>
                      <p className="text-xs font-sans leading-relaxed text-gray-200">
                        {verdict.message}
                      </p>
                    </div>
                  )}

                  {/* Scientific metadata warnings */}
                  <div className="bg-amber-500/[0.02] border border-amber-500/10 rounded-xl p-5 space-y-3">
                    <h4 className="text-xs font-mono font-bold text-[#e0a44c] uppercase flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      Aviso de Autonomia Humana
                    </h4>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      Este grau de confiança representa uma <strong className="text-gray-300">leitura lógica de evidências encontradas no código do arquivo</strong>, não um veredito absoluto. Metadados podem ser fraudulentamente estruturados do zero, emulados por renderizadores ou intencionalmente removidos por redes sociais de compressão. A decisão final recai exclusivamente sobre a interpretação crítica humana.
                    </p>
                  </div>
                </div>

                {/* Column RIGHT: Metadata panels, Signals checklist and Timelines (Span 7) */}
                <div className="lg:col-span-7 space-y-6">
                  
                  {/* Ficha Laboratorial / Metadata interpretation fields */}
                  <MetadataPanel meta={meta} />

                  {/* Signals check list (Cadeia de Evidências) */}
                  {signals && (
                    <SignalChecklist signals={signals} score={verdict?.score || 50} />
                  )}

                  {/* Historical events (Rastros Cronológicos) */}
                  {timeline && <Timeline events={timeline} />}
                </div>

              </div>

              {/* Action resets footer */}
              <div className="p-4 bg-[#12161a] border border-[#23272d] rounded-xl flex justify-between items-center">
                <span className="text-xs text-gray-400 font-mono">
                  Deseja carregar outro fósseo digital para catalogação?
                </span>
                <button
                  onClick={handleReset}
                  className="cursor-pointer flex items-center gap-2 px-5 py-2 rounded-md bg-[#e0a44c] hover:bg-[#c98e3b] text-[#0d0f12] font-mono text-xs font-bold uppercase tracking-wider transition-all"
                >
                  Confirmar Reinício <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </motion.div>
          )}
        </AnimatePresence>

        {/* Global technical loading spinner indicator overlay */}
        <AnimatePresence>
          {isAnalyzing && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#0d0f12]/80 backdrop-blur-sm z-[999] flex flex-col items-center justify-center gap-4"
            >
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 border-4 border-[#23272d] rounded-full"></div>
                <div className="absolute inset-0 border-4 border-t-[#e0a44c] rounded-full animate-spin"></div>
              </div>
              <div className="text-center space-y-1">
                <p className="font-mono text-sm tracking-widest text-[#e0a44c] uppercase font-bold animate-pulse">
                  Minerando Proveniência...
                </p>
                <p className="font-mono text-[10px] text-gray-500 uppercase">
                  Desempacotando cabeçalho exifr e escaneando tags binárias
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* Persistent Archive Footer */}
      <footer className="mt-20 border-t border-[#1e2329] pt-8">
        <div className="max-w-7xl mx-auto px-4 text-center sm:text-left flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono font-bold text-gray-400">
              LASTRO. <span className="text-xs font-normal text-gray-500">arquivo da internet humana</span>
            </div>
            <p className="text-[10px] text-gray-600 font-mono">
              Salvas e análises executadas em conformidade com as diretivas de privacidade criptográfica client-side.
            </p>
          </div>
          <div className="flex gap-4">
            <span className="text-[10px] font-mono text-gray-500">PROJETADO EM 2026 // BRASIL</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
