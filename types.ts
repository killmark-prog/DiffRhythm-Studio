
export interface RhythmParams {
  bpm: number;
  timeSignature: string;
  complexity: number;
  syncopation: number;
}

export interface GenerationParams {
  lyrics: string;
  style: string;
  prompt: string;
  rhythm: RhythmParams;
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
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
