import fs from "fs";
import path from "path";
import { saveAudioFile } from "../../src/services/audioRecordingService";

let mkdirSyncSpy: jest.SpyInstance;
let writeFileSyncSpy: jest.SpyInstance;

beforeEach(() => {
  mkdirSyncSpy = jest.spyOn(fs, "mkdirSync").mockImplementation(() => undefined);
  writeFileSyncSpy = jest.spyOn(fs, "writeFileSync").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("saveAudioFile", () => {
  it("creates the session/task directory tree with recursive flag", () => {
    saveAudioFile("abc123", "1", Buffer.from("x"), "webm");
    expect(mkdirSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task1")),
      { recursive: true }
    );
  });

  it("writes the buffer to audio.webm", () => {
    const buf = Buffer.from("fake-audio-data");
    saveAudioFile("abc123", "2", buf, "webm");
    expect(writeFileSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task2", "audio.webm")),
      buf
    );
  });

  it("uses ogg extension correctly", () => {
    saveAudioFile("abc123", "3", Buffer.from("x"), "ogg");
    expect(writeFileSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task3", "audio.ogg")),
      expect.any(Buffer)
    );
  });

  it("returns the path to the written file", () => {
    const result = saveAudioFile("xyz", "1", Buffer.from("x"), "webm");
    expect(result).toContain(path.join("session_xyz", "task1", "audio.webm"));
  });

  it("calls mkdirSync again if the task directory already exists (recursive: true handles it)", () => {
    saveAudioFile("abc123", "1", Buffer.from("first"), "webm");
    saveAudioFile("abc123", "1", Buffer.from("second"), "webm");
    expect(mkdirSyncSpy).toHaveBeenCalledTimes(2);
  });
});
