
export interface RhythmParams {
  bpm: number;
  timeSignature: string;
  complexity: number; // Visualization only
}

export interface AdvancedParams {
  numInferenceSteps: number;
  cfgStrength: number;
  scheduler: 'midpoint' | 'euler' | 'rk4';
  duration: number; // usually 95s or similar blocks
}

export interface GenerationParams {
  lyrics: string;
  style: string;
  prompt: string;
  rhythm: RhythmParams;
  advanced: AdvancedParams;
}

export interface Track {
  id: string;
  title: string;
  lyrics: string;
  style: string;
  bpm: number;
  duration: string;
  createdAt: Date;
  audioUrl?: string;
  waveform: number[];
  metadata?: {
    steps: number;
    scheduler: string;
  }
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
