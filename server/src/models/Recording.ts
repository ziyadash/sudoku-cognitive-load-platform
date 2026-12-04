export interface UploadRecordingBody {
  sessionId?: string;
  taskNumber?: string;
}

export interface MouseEvent {
  type: "move" | "click" | "scroll";
  x: number;
  y: number;
  t: number;
  button?: number;
}
