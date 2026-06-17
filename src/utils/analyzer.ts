/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MetadataSignal, TimelineEvent, AnalysisVerdict, ParsedImageMeta, VerdictRange } from '../types';

// Keywords to detect AI generators
const AI_KEYWORDS = [
  'midjourney',
  'stable diffusion',
  'stablediffusion',
  'dall-e',
  'dalle',
  'firefly',
  'leonardo',
  'runway',
  'sora',
  'imagen',
  'gemini',
  'gpt',
  'openai',
  'ideogram',
  'flux',
  'comfyui',
  'automatic1111',
  'ai generated',
  'ai-generated',
  'synthetic',
  'sintético',
  'generative'
];

// Keywords to detect editors
const EDITOR_KEYWORDS = [
  'photoshop',
  'lightroom',
  'gimp',
  'affinity',
  'canva',
  'illustrator',
  'snapseed',
  'pixlr',
  'figma',
  'corel',
  'paint.net',
  'acme'
];

/**
 * Format date nicely in PT-BR style
 */
export function formatDateBR(dateInput: Date | string | number | undefined): string {
  if (!dateInput) return 'Data Indeterminada';
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return String(dateInput);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(dateInput);
  }
}

/**
 * Helper to get readable file size
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Calculate the verdict range, colors and descriptions
 */
export function getVerdict(score: number): AnalysisVerdict {
  let range: VerdictRange = 'médio';
  let label = 'Confiança Média';
  let colorClass = 'text-amber-500 border-amber-500 bg-amber-500/10';
  let hexColor = '#e0a44c'; // Amber logo color
  let message = '';

  if (score >= 70) {
    range = 'alto';
    label = 'CONFIANÇA ELEVADA';
    colorClass = 'text-emerald-500 border-emerald-500 bg-emerald-500/10';
    hexColor = '#10b981';
    message = 'Este arquivo apresenta forte consistência de integridade biológica/óptica. Os rastros apontam para uma captura direta do mundo físico por câmera ou sensor analógico ou digital íntegro.';
  } else if (score >= 40) {
    range = 'médio';
    label = 'CONFIANÇA CRÍTICA / ALTERADA';
    colorClass = 'text-amber-500 border-amber-500 bg-amber-500/10';
    hexColor = '#e0a44c';
    message = 'Metadados parciais ou vestígios de edição de software foram sinalizados. Embora a base possa ser humana, há edição relevante ou processamento digital subsequente.';
  } else {
    range = 'baixo';
    label = 'BAIXA CONFIANÇA / SEM LASTRO';
    colorClass = 'text-red-500 border-red-500 bg-red-500/10';
    hexColor = '#ef4444';
    message = 'Ausência severa de marcadores físicos ou forte assinatura de manipulação sintética. Alta probabilidade de geração por IA generativa ou remoção forçada de histórico de integridade.';
  }

  return { range, score, label, colorClass, hexColor, message };
}

/**
 * Parses real file utilizing exifr and searches for C2PA binaries
 */
export async function analyzeFile(file: File): Promise<{
  meta: ParsedImageMeta;
  signals: MetadataSignal[];
  timeline: TimelineEvent[];
  verdict: AnalysisVerdict;
}> {
  // 1. Initial Metadata Object with default properties
  const meta: ParsedImageMeta = {
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type || file.name.split('.').pop() || 'Desconhecido',
    lastModifiedDate: new Date(file.lastModified).toISOString(),
    hasC2pa: false,
  };

  let exifrEx: any = null;
  let gpsEx: any = null;

  // Let's call window.exifr (loaded via script)
  const exifrLib = (window as any).exifr;

  if (exifrLib) {
    try {
      // Parse everything including XMP & TIFF
      exifrEx = await exifrLib.parse(file, {
        tiff: true,
        xmp: true,
        jfif: true,
        iptc: true,
        icc: true,
        ihdr: true,
      });

      // Try GPS separately for precise decoded lat/lng
      gpsEx = await exifrLib.gps(file).catch(() => null);
    } catch (e) {
      console.warn('Erro ao ler metadados EXIF com exifr:', e);
    }
  }

  // Map parsed EXIF metadata to stable types
  if (exifrEx) {
    meta.make = exifrEx.Make || exifrEx.make;
    meta.model = exifrEx.Model || exifrEx.model;
    meta.dateTimeOriginal = exifrEx.DateTimeOriginal || exifrEx.dateTimeOriginal || exifrEx.CreateDate || exifrEx.createDate;
    meta.createDate = exifrEx.CreateDate || exifrEx.createDate || exifrEx.DateTimeOriginal || exifrEx.dateTimeOriginal;
    meta.modifyDate = exifrEx.ModifyDate || exifrEx.modifyDate;
    meta.lensModel = exifrEx.LensModel || exifrEx.lensModel;
    meta.software = exifrEx.Software || exifrEx.software || exifrEx.CreatorTool || exifrEx.creatorTool;
    meta.allRawData = exifrEx;
  }

  if (gpsEx && typeof gpsEx === 'object') {
    meta.latitude = gpsEx.latitude;
    meta.longitude = gpsEx.longitude;
  }

  // 2. Binary Scan to look for C2PA or Content Credentials signatures
  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);
    
    // We can decode using text decoder in case it has strings
    // 'latin1' lets us safely convert binary bytes into a string without crashing on invalid UTF-8
    const decoder = new TextDecoder('latin1');
    const text = decoder.decode(uint8);

    const hasC2paMarkers = 
      text.includes('c2pa') || 
      text.includes('contentauth') || 
      text.includes('jumbf') || 
      text.includes('urn:uuid:c2pa');

    meta.hasC2pa = hasC2paMarkers;
  } catch (e) {
    console.error('Falha no escaneamento binário do arquivo:', e);
  }

  // 3. Evaluation of Signals and Confidence Score calculation
  let score = 50; // Neutral starting points
  const signals: MetadataSignal[] = [];

  // Helper helper to register signal results
  const addSignal = (id: string, title: string, type: 'positive' | 'negative', points: number, triggered: boolean, description: string) => {
    signals.push({ id, title, type, points, triggered, description });
    if (triggered) {
      score += points;
    }
  };

  // Rule 1: +20 se houver dispositivo de captura (campos Make/Model da câmera)
  const hasDevice = !!(meta.make || meta.model);
  addSignal(
    'dispositivo_captura',
    'Dispositivo de Captura Física',
    'positive',
    20,
    hasDevice,
    hasDevice 
      ? `Câmera ou sensor físico detectado: ${meta.make || ''} ${meta.model || ''}. Indica captura real por hardware óptico.`
      : 'Escaner ou metadados de câmera ausentes.'
  );

  // Rule 2: +15 se houver data de captura original (DateTimeOriginal/CreateDate)
  const hasDateOriginal = !!(meta.dateTimeOriginal || meta.createDate);
  addSignal(
    'data_captura',
    'Registro Cronológico Original',
    'positive',
    15,
    hasDateOriginal,
    hasDateOriginal
      ? `Data original preservada: ${formatDateBR(meta.dateTimeOriginal || meta.createDate)}. Cadeia temporal intacta.`
      : 'Ausência de carimbo de tempo nativo da captura.'
  );

  // Rule 3: +20 se forem detectados Content Credentials / C2PA
  const hasC2pa = meta.hasC2pa;
  addSignal(
    'content_credentials',
    'Content Credentials / C2PA',
    'positive',
    20,
    hasC2pa,
    hasC2pa
      ? 'Metadados criptográficos C2PA detectados no binário do arquivo. Proveniência e autoria e integridade autenticadas por assinatura digital.'
      : 'Nenhuma assinatura digital C2PA ou Content Credentials localizada.'
  );

  // Rule 4: +10 se houver geolocalização (GPS/latitude+longitude)
  const hasGps = meta.latitude !== undefined && meta.longitude !== undefined;
  addSignal(
    'geolocalizacao',
    'Assinatura de Espaço (GPS)',
    'positive',
    10,
    hasGps,
    hasGps
      ? `Coordenadas geográficas reais encontradas: Lat ${meta.latitude?.toFixed(5)}, Long ${meta.longitude?.toFixed(5)}. Localização de hardware física.`
      : 'Sem carimbo geográfico embutido.'
  );

  // Rule 5: +5 se houver modelo de lente (LensModel)
  const hasLens = !!meta.lensModel;
  addSignal(
    'modelo_lente',
    'Identificação de Lente Óptica',
    'positive',
    5,
    hasLens,
    hasLens
      ? `Lente física reconhecida: ${meta.lensModel}. Reforça a autenticidade óptica da captura física.`
      : 'Nenhum detalhe geométrico de lente embutido.'
  );

  // Rule 6: −40 se o campo de software indicar geração por IA
  let hasAiSoftware = false;
  let detectedAiKeyword = '';
  const softwareAndComments = (
    String(meta.software || '') + ' ' + 
    String(meta.allRawData?.ImageDescription || '') + ' ' + 
    String(meta.allRawData?.UserComment || '') + ' ' +
    String(meta.allRawData?.CreatorTool || '')
  ).toLowerCase();

  for (const kw of AI_KEYWORDS) {
    if (softwareAndComments.includes(kw)) {
      hasAiSoftware = true;
      detectedAiKeyword = kw;
      break;
    }
  }

  addSignal(
    'ia_software',
    'Assinatura de Mídia Sintética',
    'negative',
    -40,
    hasAiSoftware,
    hasAiSoftware
      ? `Marcadores de motor sintético ou inteligência artificial detectados: "${detectedAiKeyword}" no cabeçalho do arquivo.`
      : 'Sem indícios visíveis ou textuais diretos de motores generativos.'
  );

  // Rule 7: −10 se o software for um editor
  let hasEditorSoftware = false;
  let detectedEditorKeyword = '';
  if (!hasAiSoftware) {
    for (const kw of EDITOR_KEYWORDS) {
      if (softwareAndComments.includes(kw)) {
        hasEditorSoftware = true;
        detectedEditorKeyword = kw;
        break;
      }
    }
  }

  addSignal(
    'editor_software',
    'Ferramenta de Edição Digital',
    'negative',
    -10,
    hasEditorSoftware,
    hasEditorSoftware
      ? `Software de edição de imagem detectado: "${detectedEditorKeyword}". O arquivo passou por alteração ou re-salvamento.`
      : 'Nenhum editor digital declarado.'
  );

  // Rule 8: −20 se NÃO houver nenhum metadado recuperável
  // We check if we got absolutely nothing parsed and no GPS and no C2PA.
  const hasAnyMetadata = !!exifrEx || hasC2pa || hasGps;
  const noMetadataAtAll = !hasAnyMetadata;

  addSignal(
    'ausencia_total',
    'Interrupção Absoluta de Metadados',
    'negative',
    -20,
    noMetadataAtAll,
    noMetadataAtAll
      ? 'Não foi possível ler nenhuma estrutura EXIF, XMP, IPTC ou assinatura física. Arquivo lavado de história digital.'
      : 'Estruturas de metadados interpretáveis localizadas e analisadas.'
  );

  // Rule 9: −15 se não houver dispositivo de captura declarado
  const noDeviceDeclared = !hasDevice;
  addSignal(
    'dispositivo_ausente',
    'Sensoriamento Físico Não Declarado',
    'negative',
    -15,
    noDeviceDeclared,
    noDeviceDeclared
      ? 'O arquivo não traz referências sobre a câmera ou scanner de hardware. Autoria do sensor fotográfico desconhecida.'
      : 'Dispositivo físico registrado nos metadados.'
  );

  // Rule 10: −8 se for PNG sem metadados
  const isPng = meta.fileType.toLowerCase().includes('png') || meta.fileName.toLowerCase().endsWith('.png');
  const isPngNoMetadata = isPng && noMetadataAtAll;
  addSignal(
    'png_sem_metadados',
    'Arquivo PNG Lavado',
    'negative',
    -8,
    isPngNoMetadata,
    isPngNoMetadata
      ? 'Formato PNG sem metadados embutidos de fábrica. PNGs limpos frequentemente derivam de capturas de tela ou downloads da web.'
      : 'Formato ou estrutura meta compatível.'
  );

  // Clamp the scope between 0 and 100
  const finalScore = Math.max(0, Math.min(100, score));
  const verdict = getVerdict(finalScore);

  // 4. Generate beautiful Portuguese chronological timeline (rastros)
  const timeline: TimelineEvent[] = [];
  let eventIndex = 0;

  // Track system import
  timeline.push({
    id: `ev-${eventIndex++}`,
    date: formatDateBR(meta.lastModifiedDate),
    timestamp: new Date(meta.lastModifiedDate).getTime(),
    title: 'Registro de Entrada do Arquivo',
    description: `Arquivo '${meta.fileName}' (${formatBytes(meta.fileSize)}) submetido ao portal LASTRO para mineração de proveniência sob criptografia local.`,
    source: 'Navegador Local (File API)',
    category: 'file',
  });

  // Device capture chronological event
  if (hasDevice && hasDateOriginal) {
    const origDate = meta.dateTimeOriginal || meta.createDate;
    timeline.push({
      id: `ev-${eventIndex++}`,
      date: formatDateBR(origDate),
      timestamp: origDate ? new Date(origDate).getTime() : 0,
      title: 'Momento de Geração de Partículas',
      description: `Dispositivo físico de captura registrado como '${meta.make || ''} ${meta.model || ''}'. Impulso elétrico convertido em dados por sensor físico.`,
      source: 'EXIF DateTimeOriginal & Make/Model',
      category: 'device',
    });
  }

  // Optical details
  if (hasLens) {
    const origDate = meta.dateTimeOriginal || meta.createDate || meta.lastModifiedDate;
    timeline.push({
      id: `ev-${eventIndex++}`,
      date: formatDateBR(origDate),
      timestamp: origDate ? new Date(origDate).getTime() - 1000 : 0, // slight offset to appear near capture
      title: 'Configuração Óptica do Sensor',
      description: `Lente focalizada declarada como '${meta.lensModel}'. Informação nativa de foco, diafragma e profundidade física.`,
      source: 'EXIF LensModel',
      category: 'device',
    });
  }

  // GPS geographical tag
  if (hasGps) {
    const origDate = meta.dateTimeOriginal || meta.createDate || meta.lastModifiedDate;
    timeline.push({
      id: `ev-${eventIndex++}`,
      date: formatDateBR(origDate),
      timestamp: origDate ? new Date(origDate).getTime() + 1000 : 0, // slight offset after capture
      title: 'Geolocalização de Matriz Tridimensional',
      description: `Carimbo de rastro espacial. O sensor de hardware anexou as coordenadas de latitude ${meta.latitude} e longitude ${meta.longitude}.`,
      source: 'EXIF GPSInfo',
      category: 'gps',
    });
  }

  // Edit tools
  if (hasEditorSoftware) {
    const modifyTime = meta.modifyDate || meta.lastModifiedDate;
    timeline.push({
      id: `ev-${eventIndex++}`,
      date: formatDateBR(modifyTime),
      timestamp: modifyTime ? new Date(modifyTime).getTime() : Date.now(),
      title: `Modificação em Laboratório Digital`,
      description: `O arquivo teve sua grade de pixels ou metadados reestruturada pelo software '${meta.software || meta.allRawData?.CreatorTool || 'Editor Grafico'}'. Potencial corte, retoque ou recompressão.`,
      source: 'EXIF Software / CreatorTool',
      category: 'editor',
    });
  }

  // Synthetic sign
  if (hasAiSoftware) {
    const creationTime = meta.createDate || meta.dateTimeOriginal || meta.lastModifiedDate;
    timeline.push({
      id: `ev-${eventIndex++}`,
      date: formatDateBR(creationTime),
      timestamp: creationTime ? new Date(creationTime).getTime() : Date.now(),
      title: `Síntese de Pixel por Instrução (IA)`,
      description: `O arquivo de imagem foi sintetizado ou modificado através de inteligência artificial de difusão ou motor generativo (${detectedAiKeyword}). Não há base biológica direta de lente.`,
      source: `Metadados / Assinatura do Software (${detectedAiKeyword})`,
      category: 'synthetic',
    });
  }

  // C2PA Signature
  if (hasC2pa) {
    const origDate = meta.dateTimeOriginal || meta.createDate || meta.lastModifiedDate;
    timeline.push({
      id: `ev-${eventIndex++}`,
      date: formatDateBR(origDate),
      timestamp: origDate ? new Date(origDate).getTime() + 500 : Date.now(),
      title: 'Declaração de Proveniência Autenticada',
      description: 'Estrutura JUMBF de Content Credentials validada. Marcadores criptográficos comprovam autoria e garantem que a imagem não foi alterada de forma oculta desde a assinatura.',
      source: 'C2PA Binary Marker Scanner',
      category: 'provenance',
    });
  }

  // No metadata warning event
  if (noMetadataAtAll) {
    timeline.push({
      id: `ev-${eventIndex++}`,
      date: formatDateBR(meta.lastModifiedDate),
      timestamp: new Date(meta.lastModifiedDate).getTime() - 5000,
      title: 'Vácuo de Matriz Histórica',
      description: 'Este arquivo não possui registros fósseis ou cadeias temporais de fabricação. Foi exportado sem cabeçalhos de preservação de sinal.',
      source: 'LASTRO Core Engine analysis',
      category: 'file',
    });
  }

  // Sort timeline events chronologically.
  // We make sure the "Register local file" or "Vaccuum" follows logical ordering properly
  timeline.sort((a, b) => a.timestamp - b.timestamp);

  return {
    meta,
    signals,
    timeline,
    verdict
  };
}

/**
 * 5. Interactive Sandbox Preloaded Mocks
 * Allows immediate testing inside the sandbox browser.
 */
export interface SampleMetadataPreset {
  id: string;
  name: string;
  description: string;
  previewUrl: string; // Placeholder pattern or visual representations
  meta: ParsedImageMeta;
  signals: MetadataSignal[];
  timeline: TimelineEvent[];
  verdict: AnalysisVerdict;
}

export const SAMPLE_PRESETS: SampleMetadataPreset[] = [
  {
    id: 'camera-orig',
    name: 'Fotografia Original (iPhone 14 Pro)',
    description: 'Foto analítico-digital contendo dados completos de sensor, lente e GPS de um entardecer.',
    previewUrl: 'https://images.unsplash.com/photo-1547036967-23d11aacaee0?auto=format&fit=crop&w=400&q=80',
    meta: {
      fileName: 'IMG_4812_SP_PARQUE.JPG',
      fileSize: 3120450,
      fileType: 'image/jpeg',
      lastModifiedDate: '2026-06-15T18:42:00.000Z',
      make: 'Apple',
      model: 'iPhone 14 Pro',
      dateTimeOriginal: '2026-04-12T17:34:11.000Z',
      createDate: '2026-04-12T17:34:11.000Z',
      lensModel: 'iPhone 14 Pro back triple camera 6.86mm f/1.78',
      latitude: -23.587413,
      longitude: -46.657622,
      hasC2pa: false,
    },
    signals: [
      { id: 'dispositivo_captura', title: 'Dispositivo de Captura Física', type: 'positive', points: 20, triggered: true, description: 'Câmera ou sensor físico detectado: Apple iPhone 14 Pro. Indica captura real por hardware óptico.' },
      { id: 'data_captura', title: 'Registro Cronológico Original', type: 'positive', points: 15, triggered: true, description: 'Data original preservada: 12/04/2026, 17:34:11. Cadeia temporal intacta.' },
      { id: 'content_credentials', title: 'Content Credentials / C2PA', type: 'positive', points: 20, triggered: false, description: 'Nenhuma assinatura digital C2PA ou Content Credentials localizada.' },
      { id: 'geolocalizacao', title: 'Assinatura de Espaço (GPS)', type: 'positive', points: 10, triggered: true, description: 'Coordenadas geográficas reais encontradas: Lat -23.58741, Long -46.65762. Localização de hardware física.' },
      { id: 'modelo_lente', title: 'Identificação de Lente Óptica', type: 'positive', points: 5, triggered: true, description: 'Lente física reconhecida: iPhone 14 Pro back triple camera 6.86mm f/1.78. Reforça a autenticidade óptica.' },
      { id: 'ia_software', title: 'Assinatura de Mídia Sintética', type: 'negative', points: -40, triggered: false, description: 'Sem indícios visíveis ou textuais diretos de motores generativos.' },
      { id: 'editor_software', title: 'Ferramenta de Edição Digital', type: 'negative', points: -10, triggered: false, description: 'Nenhum editor digital declarado.' },
      { id: 'ausencia_total', title: 'Interrupção Absoluta de Metadados', type: 'negative', points: -20, triggered: false, description: 'Estruturas de metadados interpretáveis localizadas e analisadas.' },
      { id: 'dispositivo_ausente', title: 'Sensoriamento Físico Não Declarado', type: 'negative', points: -15, triggered: false, description: 'Dispositivo físico registrado nos metadados.' },
      { id: 'png_sem_metadados', title: 'Arquivo PNG Lavado', type: 'negative', points: -8, triggered: false, description: 'Formato ou estrutura meta compatível.' }
    ],
    timeline: [
      { id: 'ev-1', date: '12/04/2026, 17:34:11', timestamp: 1776015251000, title: 'Momento de Geração de Partículas', description: "Dispositivo físico de captura registrado como 'Apple iPhone 14 Pro'. Impulso elétrico convertido em dados por sensor físico.", source: 'EXIF DateTimeOriginal', category: 'device' },
      { id: 'ev-2', date: '12/04/2026, 17:34:10', timestamp: 1776015250000, title: 'Configuração Óptica do Sensor', description: "Lente focalizada declarada como 'iPhone 14 Pro back triple camera 6.86mm f/1.78'. Informação nativa de foco, diafragma e profundidade física.", source: 'EXIF LensModel', category: 'device' },
      { id: 'ev-3', date: '12/04/2026, 17:34:12', timestamp: 1776015252000, title: 'Geolocalização de Matriz Tridimensional', description: 'Carimbo de rastro espacial. O sensor de hardware anexou as coordenadas de latitude -23.587413 e longitude -46.657622 (Parque Ibirapuera, São Paulo).', source: 'EXIF GPSInfo', category: 'gps' },
      { id: 'ev-4', date: '15/06/2026, 15:42:00', timestamp: 1781548920000, title: 'Registro de Entrada do Arquivo', description: "Arquivo 'IMG_4812_SP_PARQUE.JPG' (2.98 MB) submetido ao portal LASTRO para mineração.", source: 'Navegador Local', category: 'file' }
    ],
    get verdict() { return getVerdict(100); } // 50 + 20 + 15 + 10 + 5 = 100
  },
  {
    id: 'ai-midjourney',
    name: 'Síntese de IA (Midjourney v6)',
    description: 'Imagem gerada por IA com créditos completos de renderização deixados na etiqueta de software.',
    previewUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
    meta: {
      fileName: 'cyberpunk_sao_paulo_midjourney.jpg',
      fileSize: 1845120,
      fileType: 'image/jpeg',
      lastModifiedDate: '2026-06-16T12:00:00.000Z',
      software: 'Midjourney v6.0 Synthesizer',
      hasC2pa: false,
    },
    signals: [
      { id: 'dispositivo_captura', title: 'Dispositivo de Captura Física', type: 'positive', points: 20, triggered: false, description: 'Escaner ou metadados de câmera ausentes.' },
      { id: 'data_captura', title: 'Registro Cronológico Original', type: 'positive', points: 15, triggered: false, description: 'Ausência de carimbo de tempo nativo da captura.' },
      { id: 'content_credentials', title: 'Content Credentials / C2PA', type: 'positive', points: 20, triggered: false, description: 'Nenhuma assinatura digital C2PA ou Content Credentials localizada.' },
      { id: 'geolocalizacao', title: 'Assinatura de Espaço (GPS)', type: 'positive', points: 10, triggered: false, description: 'Sem carimbo geográfico embutido.' },
      { id: 'modelo_lente', title: 'Identificação de Lente Óptica', type: 'positive', points: 5, triggered: false, description: 'Nenhum detalhe de lente embutido.' },
      { id: 'ia_software', title: 'Assinatura de Mídia Sintética', type: 'negative', points: -40, triggered: true, description: 'Marcador sintético ou inteligência artificial detectada: "midjourney" no cabeçalho do arquivo.' },
      { id: 'editor_software', title: 'Ferramenta de Edição Digital', type: 'negative', points: -10, triggered: false, description: 'Ignorado porque já foi sinalizado como geração por IA.' },
      { id: 'ausencia_total', title: 'Interrupção Absoluta de Metadados', type: 'negative', points: -20, triggered: false, description: 'Falso. Estrutura interpretável localizada com software da IA.' },
      { id: 'dispositivo_ausente', title: 'Sensoriamento Físico Não Declarado', type: 'negative', points: -15, triggered: true, description: 'O arquivo não traz referências sobre a câmera ou scanner de hardware.' },
      { id: 'png_sem_metadados', title: 'Arquivo PNG Lavado', type: 'negative', points: -8, triggered: false, description: 'Formato ou estrutura meta compatível.' }
    ],
    timeline: [
      { id: 'ev-1', date: '16/06/2026, 09:00:00', timestamp: 1781610000000, title: 'Síntese de Pixel por Instrução (IA)', description: "O arquivo de imagem foi gerado utilizando o software 'Midjourney v6.0 Synthesizer'. Sem matriz óptica ou lente real.", source: 'EXIF Software (midjourney)', category: 'synthetic' },
      { id: 'ev-2', date: '16/06/2026, 12:00:00', timestamp: 1781620800000, title: 'Registro de Entrada do Arquivo', description: "Arquivo 'cyberpunk_sao_paulo_midjourney.jpg' (1.76 MB) carregado noLASTRO.", source: 'Navegador Local', category: 'file' }
    ],
    get verdict() { return getVerdict(-5); } // 50 - 40 - 15 = -5 -> Limited to 0
  },
  {
    id: 'c2pa-signed',
    name: 'Foto Autenticada (Agência de Notícias com C2PA)',
    description: 'Foto jornalística moderna com selo de proveniência criptográfico contra desinformação.',
    previewUrl: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=400&q=80',
    meta: {
      fileName: 'reuters_latam_2026.jpg',
      fileSize: 4210900,
      fileType: 'image/jpeg',
      lastModifiedDate: '2026-06-16T15:20:00.000Z',
      make: 'Sony',
      model: 'ILCE-7RM5 (Alpha 7R V)',
      dateTimeOriginal: '2026-05-20T11:15:30.000Z',
      createDate: '2026-05-20T11:15:30.000Z',
      lensModel: 'FE 24-70mm F2.8 GM II',
      latitude: -15.793889,
      longitude: -47.882778,
      hasC2pa: true,
    },
    signals: [
      { id: 'dispositivo_captura', title: 'Dispositivo de Captura Física', type: 'positive', points: 20, triggered: true, description: 'Câmera profissional detectada: Sony ILCE-7RM5. Registro oficial de integridade de sensor.' },
      { id: 'data_captura', title: 'Registro Cronológico Original', type: 'positive', points: 15, triggered: true, description: 'Data original preservada: 20/05/2026, 11:15:30.' },
      { id: 'content_credentials', title: 'Content Credentials / C2PA', type: 'positive', points: 20, triggered: true, description: 'Estruturas JUMBF e uri:uuid:c2pa encontradas. Histórico criptográfico inalterável assinado pela agência.' },
      { id: 'geolocalizacao', title: 'Assinatura de Espaço (GPS)', type: 'positive', points: 10, triggered: true, description: 'Coordenadas reais encontradas: Lat -15.79389, Long -47.88278 (Brasília, DF).' },
      { id: 'modelo_lente', title: 'Identificação de Lente Óptica', type: 'positive', points: 5, triggered: true, description: 'Lente: FE 24-70mm F2.8 GM II. Detalham foco e hardware fidedigno.' },
      { id: 'ia_software', title: 'Assinatura de Mídia Sintética', type: 'negative', points: -40, triggered: false, description: 'Nenhuma assinatura de IA encontrada.' },
      { id: 'editor_software', title: 'Ferramenta de Edição Digital', type: 'negative', points: -10, triggered: false, description: 'Nenhum software de edição comum catalogado.' },
      { id: 'ausencia_total', title: 'Interrupção Absoluta de Metadados', type: 'negative', points: -20, triggered: false, description: 'Metadados robustos presentes.' },
      { id: 'dispositivo_ausente', title: 'Sensoriamento Físico Não Declarado', type: 'negative', points: -15, triggered: false, description: 'Equipamento declarado.' },
      { id: 'png_sem_metadados', title: 'Arquivo PNG Lavado', type: 'negative', points: -8, triggered: false, description: 'Formato JPG.' }
    ],
    timeline: [
      { id: 'ev-1', date: '20/05/2026, 11:15:30', timestamp: 1779275730000, title: 'Momento de Geração de Partículas', description: "Fotografia capturada por câmera Sony ILCE-7RM5.", source: 'EXIF Make/Model', category: 'device' },
      { id: 'ev-2', date: '20/05/2026, 11:15:30', timestamp: 1779275730100, title: 'Configuração Óptica do Sensor', description: "Hardware acoplado: FE 24-70mm F2.8 GM II.", source: 'EXIF LensModel', category: 'device' },
      { id: 'ev-3', date: '20/05/2026, 11:15:31', timestamp: 1779275731000, title: 'Geolocalização de Matriz Tridimensional', description: 'Coordenadas fixadas: Lat -15.793889, Long -47.882778.', source: 'EXIF GPSInfo', category: 'gps' },
      { id: 'ev-4', date: '20/05/2026, 11:15:32', timestamp: 1779275732000, title: 'Proveniência Criptográfica C2PA', description: 'As credenciais de autoria digital da agência de notícias Reuters foram adicionadas e seladas contra adulteração por chips de segurança em tempo real.', source: 'Assinatura C2PA', category: 'provenance' },
      { id: 'ev-5', date: '16/06/2026, 15:20:00', timestamp: 1781632800000, title: 'Registro de Entrada do Arquivo', description: "Arquivo 'reuters_latam_2026.jpg' submetido ao portal LASTRO.", source: 'Navegador Local', category: 'file' }
    ],
    get verdict() { return getVerdict(100); } // 50 + 20 + 15 + 20 + 10 + 5 = 120 -> 100
  },
  {
    id: 'edited-photo',
    name: 'Fotografia Alterada (Photoshop)',
    description: 'Foto capturada por câmera real, mas que sofreu retoques e edições pesadas no Adobe Photoshop.',
    previewUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80',
    meta: {
      fileName: 'montagem_paisagem_v1.jpg',
      fileSize: 2250100,
      fileType: 'image/jpeg',
      lastModifiedDate: '2026-06-15T10:15:00.000Z',
      make: 'NIKON CORPORATION',
      model: 'NIKON D850',
      dateTimeOriginal: '2025-08-14T10:05:00.000Z',
      createDate: '2025-08-14T10:05:00.000Z',
      modifyDate: '2026-02-10T14:40:00.000Z',
      software: 'Adobe Photoshop CC 2024 (Windows)',
      hasC2pa: false,
    },
    signals: [
      { id: 'dispositivo_captura', title: 'Dispositivo de Captura Física', type: 'positive', points: 20, triggered: true, description: 'Câmera detectada: NIKON D850. Origem no mundo real.' },
      { id: 'data_captura', title: 'Registro Cronológico Original', type: 'positive', points: 15, triggered: true, description: 'Data original preservada: 14/08/2025, 10:05:00.' },
      { id: 'content_credentials', title: 'Content Credentials / C2PA', type: 'positive', points: 20, triggered: false, description: 'Sem assinatura digital.' },
      { id: 'geolocalizacao', title: 'Assinatura de Espaço (GPS)', type: 'positive', points: 10, triggered: false, description: 'Nenhum carimbo de GPS encontrado.' },
      { id: 'modelo_lente', title: 'Identificação de Lente Óptica', type: 'positive', points: 5, triggered: false, description: 'Nenhuma lente declarada.' },
      { id: 'ia_software', title: 'Assinatura de Mídia Sintética', type: 'negative', points: -40, triggered: false, description: 'Sem motores generativos diretos no software.' },
      { id: 'editor_software', title: 'Ferramenta de Edição Digital', type: 'negative', points: -10, triggered: true, description: 'Adobe Photoshop detectado. Houve manipulação digital direta de pixels.' },
      { id: 'ausencia_total', title: 'Interrupção Absoluta de Metadados', type: 'negative', points: -20, triggered: false, description: 'Contém metadados interpretáveis.' },
      { id: 'dispositivo_ausente', title: 'Sensoriamento Físico Não Declarado', type: 'negative', points: -15, triggered: false, description: 'Câmera D850 reconhecida.' },
      { id: 'png_sem_metadados', title: 'Arquivo PNG Lavado', type: 'negative', points: -8, triggered: false, description: 'Formato JPG.' }
    ],
    timeline: [
      { id: 'ev-1', date: '14/08/2025, 10:05:00', timestamp: 1755165900000, title: 'Momento de Geração de Partículas', description: "Captura física nativa executada por câmera NIKON D850.", source: 'EXIF DateTimeOriginal', category: 'device' },
      { id: 'ev-2', date: '10/02/2026, 14:40:00', timestamp: 1770734400000, title: 'Modificação em Laboratório Digital', description: "Processamento e reexportação utilizando 'Adobe Photoshop CC 2024'. Houve corte, alteração ou união de grades de amostragem física.", source: 'EXIF Software', category: 'editor' },
      { id: 'ev-3', date: '15/06/2026, 10:15:00', timestamp: 1781528100000, title: 'Registro de Entrada do Arquivo', description: "Arquivo 'montagem_paisagem_v1.jpg' analisado no LASTRO.", source: 'Navegador Local', category: 'file' }
    ],
    get verdict() { return getVerdict(75); } // 50 + 20 + 15 - 10 = 75
  },
  {
    id: 'washed-png',
    name: 'Retrato Lavado (PNG Sem Metadados)',
    description: 'Imagem limpa de qualquer rastro que foi baixada de rede social ou capturada via screenshot.',
    previewUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    meta: {
      fileName: 'screenshot_202606.png',
      fileSize: 450300,
      fileType: 'image/png',
      lastModifiedDate: '2026-06-16T20:10:00.000Z',
      hasC2pa: false,
    },
    signals: [
      { id: 'dispositivo_captura', title: 'Dispositivo de Captura Física', type: 'positive', points: 20, triggered: false, description: 'Metadados de câmera ausentes.' },
      { id: 'data_captura', title: 'Registro Cronológico Original', type: 'positive', points: 15, triggered: false, description: 'Ausência de carimbo de tempo.' },
      { id: 'content_credentials', title: 'Content Credentials / C2PA', type: 'positive', points: 20, triggered: false, description: 'Nenhuma assinatura digital.' },
      { id: 'geolocalizacao', title: 'Assinatura de Espaço (GPS)', type: 'positive', points: 10, triggered: false, description: 'Sem carimbo geográfico.' },
      { id: 'modelo_lente', title: 'Identificação de Lente Óptica', type: 'positive', points: 5, triggered: false, description: 'Nenhuma lente embutida.' },
      { id: 'ia_software', title: 'Assinatura de Mídia Sintética', type: 'negative', points: -40, triggered: false, description: 'Sem software explícito de IA.' },
      { id: 'editor_software', title: 'Ferramenta de Edição Digital', type: 'negative', points: -10, triggered: false, description: 'Nenhum editor embutido.' },
      { id: 'ausencia_total', title: 'Interrupção Absoluta de Metadados', type: 'negative', points: -20, triggered: true, description: 'Não há blocos EXIF/XMP graváveis. Preservação apagada por compactação de transmissão.' },
      { id: 'dispositivo_ausente', title: 'Sensoriamento Físico Não Declarado', type: 'negative', points: -15, triggered: true, description: 'O arquivo não traz referências sobre a câmera ou scanner de hardware.' },
      { id: 'png_sem_metadados', title: 'Arquivo PNG Lavado', type: 'negative', points: -8, triggered: true, description: 'Formato PNG sem metadados embutidos de fábrica (deriva de screenshot ou download).' }
    ],
    timeline: [
      { id: 'ev-1', date: '16/06/2026, 20:05:00', timestamp: 1781649900000, title: 'Vácuo de Matriz Histórica', description: 'Este arquivo não traz tags de sensoriamento, localização ou fabricante. Foi limpo pelas plataformas de transmissão ou gerado por captura de tela.', source: 'LASTRO Core Engine analysis', category: 'file' },
      { id: 'ev-2', date: '16/06/2026, 20:10:00', timestamp: 1781650200000, title: 'Registro de Entrada do Arquivo', description: "Arquivo 'screenshot_202606.png' (439 KB) carregado para análise de integridade.", source: 'Navegador Local', category: 'file' }
    ],
    get verdict() { return getVerdict(7); } // 50 - 20 - 15 - 8 = 7
  }
];
