
export interface ImageState {
  original: string | null;
  processed: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface BrushSettings {
  size: number;
  color: string;
}

export enum AppMode {
  IDLE = 'IDLE',
  EDITING = 'EDITING',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT'
}
