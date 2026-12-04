import fs from "fs";
import path from "path";
import { saveVideoFile } from "../../src/services/videoRecordingService";

let mkdirSyncSpy: jest.SpyInstance;
let writeFileSyncSpy: jest.SpyInstance;

beforeEach(() => {
  mkdirSyncSpy = jest.spyOn(fs, "mkdirSync").mockImplementation(() => undefined);
  writeFileSyncSpy = jest.spyOn(fs, "writeFileSync").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("saveVideoFile", () => {
  it("creates the session/task directory tree with recursive flag", () => {
    saveVideoFile("abc123", "1", Buffer.from("x"), "webm");
    expect(mkdirSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task1")),
      { recursive: true }
    );
  });

  it("writes the buffer to video.webm", () => {
    const buf = Buffer.from("fake-video-data");
    saveVideoFile("abc123", "2", buf, "webm");
    expect(writeFileSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task2", "video.webm")),
      buf
    );
  });

  it("uses mp4 extension correctly", () => {
    saveVideoFile("abc123", "3", Buffer.from("x"), "mp4");
    expect(writeFileSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task3", "video.mp4")),
      expect.any(Buffer)
    );
  });

  it("returns the path to the written file", () => {
    const result = saveVideoFile("xyz", "1", Buffer.from("x"), "webm");
    expect(result).toContain(path.join("session_xyz", "task1", "video.webm"));
  });

  it("calls mkdirSync again if the task directory already exists (recursive: true handles it)", () => {
    saveVideoFile("abc123", "1", Buffer.from("first"), "webm");
    saveVideoFile("abc123", "1", Buffer.from("second"), "webm");
    expect(mkdirSyncSpy).toHaveBeenCalledTimes(2);
  });
});
