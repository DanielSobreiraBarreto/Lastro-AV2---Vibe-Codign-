/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SignalType = 'positive' | 'negative';

export interface MetadataSignal {
  id: string;
  title: string;
  type: SignalType;
  points: number;
  triggered: boolean;
  description: string;
}

export interface TimelineEvent {
  id: string;
  date: string;
  timestamp: number; // For chronological sorting
  title: string;
  description: string;
  source: string;
  category: 'creation' | 'modification' | 'device' | 'gps' | 'synthetic' | 'editor' | 'provenance' | 'file';
}

export type VerdictRange = 'alto' | 'médio' | 'baixo';

export interface AnalysisVerdict {
  range: VerdictRange;
  score: number;
  label: string;
  colorClass: string;
  hexColor: string;
  message: string;
}

export interface ParsedImageMeta {
  fileName: string;
  fileSize: number;
  fileType: string;
  lastModifiedDate: string;
  make?: string;
  model?: string;
  dateTimeOriginal?: string;
  createDate?: string;
  modifyDate?: string;
  lensModel?: string;
  software?: string;
  latitude?: number;
  longitude?: number;
  hasC2pa: boolean;
  allRawData?: any;
}
