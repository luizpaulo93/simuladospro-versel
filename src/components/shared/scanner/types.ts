export interface ScannerResult {
  studentCode: string | null;
  examCode: string | null;
  classCode: string | null;
  schoolCode: string | null;
  answers: { questionNumber: number; selected: 'A'|'B'|'C'|'D'|'E'|'NULL'|'INVALID' }[];
  confidence: number;
  processingTimeMs: number;
  debugImageUrl?: string; // Optional overlay image to show the user
  error?: string;
}

export type ScannerStatus = 'idle' | 'scanning_qr' | 'aligning' | 'processing' | 'success' | 'error';
