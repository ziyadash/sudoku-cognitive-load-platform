export interface TaskData {
  screen_recording: string | null;
  mouse_tracking: string | null;
  webcam: string | null;
  voice_recording: string | null;
}

export interface SaveSessionRequest {
  sessionId?: string;
  participantIds?: string[];
  [key: string]: unknown;
}

export interface SessionIndex {
  savedAt?: string;
  participantIds?: string[];
  tasks?: string[];
}

export interface TaskSummary {
  name: string;
  hasJson: boolean;
  hasWebcam: boolean;
  hasAudio: boolean;
  hasScreen: boolean;
  hasMouse: boolean;
}

export interface SessionListItem {
  id: string;
  status: "complete" | "incomplete" | "corrupted" | "invalid";
  savedAt: string | null;
  participantIds?: string[];
  tasks: TaskSummary[];
}

export interface TaskMetrics {
  sessionId?: string;
  taskNumber?: number | string;
  [key: string]: unknown;
}
