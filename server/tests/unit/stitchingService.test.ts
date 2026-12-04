import fs from "fs";
import { EventEmitter } from "events";
import path from "path";
import { SESSIONS_ROOT } from "../../src/config";

// jest.mock must be at the top level — it's hoisted before imports.
// We need a stable reference to the fake process so tests can inspect it,
// so we build it outside the factory and reset it in beforeEach.
let fakeProc: EventEmitter & { unref: jest.Mock };

jest.mock("child_process", () => ({
  spawn: jest.fn(() => fakeProc),
}));

import { spawn } from "child_process";
const mockSpawn = spawn as jest.Mock;

import { checkAndStitch } from "../../src/services/stitchingService";

function taskDir(sessionId: string, taskNumber: string): string {
  return path.join(SESSIONS_ROOT, `session_${sessionId}`, `task${taskNumber}`);
}

let existsSyncSpy: jest.SpyInstance;

beforeEach(() => {
  fakeProc = Object.assign(new EventEmitter(), { unref: jest.fn() });
  mockSpawn.mockClear();
  existsSyncSpy = jest.spyOn(fs, "existsSync");
});

afterEach(() => {
  jest.restoreAllMocks();
});

// Makes existsSync return true for the three source files but false for combined.mp4.
function allFilesPresent(ext = { screen: "webm", video: "webm", audio: "webm" }): void {
  existsSyncSpy.mockImplementation((p: unknown) => {
    const filePath = p as string;
    if (filePath.endsWith(`screen.${ext.screen}`)) {return true;}
    if (filePath.endsWith(`video.${ext.video}`)) {return true;}
    if (filePath.endsWith(`audio.${ext.audio}`)) {return true;}
    return false;
  });
}

describe("checkAndStitch", () => {
  it("does not spawn ffmpeg when the screen file is missing", () => {
    existsSyncSpy.mockImplementation((p: unknown) => {
      const filePath = p as string;
      if (filePath.endsWith("video.webm")) {return true;}
      if (filePath.endsWith("audio.webm")) {return true;}
      return false;
    });

    checkAndStitch("abc123", "1");
    expect(mockSpawn).not.toHaveBeenCalled();
  });

  it("does not spawn ffmpeg when the webcam file is missing", () => {
    existsSyncSpy.mockImplementation((p: unknown) => {
      const filePath = p as string;
      if (filePath.endsWith("screen.webm")) {return true;}
      if (filePath.endsWith("audio.webm")) {return true;}
      return false;
    });

    checkAndStitch("abc123", "1");
    expect(mockSpawn).not.toHaveBeenCalled();
  });

  it("does not spawn ffmpeg when the audio file is missing", () => {
    existsSyncSpy.mockImplementation((p: unknown) => {
      const filePath = p as string;
      if (filePath.endsWith("screen.webm")) {return true;}
      if (filePath.endsWith("video.webm")) {return true;}
      return false;
    });

    checkAndStitch("abc123", "1");
    expect(mockSpawn).not.toHaveBeenCalled();
  });

  it("does not spawn ffmpeg when combined.mp4 already exists", () => {
    // Everything returns true, including combined.mp4.
    existsSyncSpy.mockReturnValue(true);

    checkAndStitch("abc123", "1");
    expect(mockSpawn).not.toHaveBeenCalled();
  });

  it("spawns ffmpeg when all three source files are present and combined.mp4 does not exist", () => {
    allFilesPresent();

    checkAndStitch("abc123", "2");
    expect(mockSpawn).toHaveBeenCalledTimes(1);
    expect(mockSpawn).toHaveBeenCalledWith(
      "ffmpeg",
      expect.any(Array),
      expect.objectContaining({ detached: true })
    );
  });

  it("passes the correct input files and hstack filter to ffmpeg", () => {
    allFilesPresent();
    const dir = taskDir("abc123", "2");

    checkAndStitch("abc123", "2");

    const args: string[] = mockSpawn.mock.calls[0][1];
    expect(args).toContain(path.join(dir, "screen.webm"));
    expect(args).toContain(path.join(dir, "video.webm"));
    expect(args).toContain(path.join(dir, "audio.webm"));
    expect(args).toContain(path.join(dir, "combined.mp4"));

    const filterIndex = args.indexOf("-filter_complex");
    expect(filterIndex).toBeGreaterThan(-1);
    expect(args[filterIndex + 1]).toContain("hstack");

    expect(args).toContain("-map");
    expect(args).toContain("2:a");
  });

  it("finds screen and webcam files with mp4 fallback extension", () => {
    allFilesPresent({ screen: "mp4", video: "mp4", audio: "webm" });

    checkAndStitch("abc123", "3");
    expect(mockSpawn).toHaveBeenCalledTimes(1);

    const args: string[] = mockSpawn.mock.calls[0][1];
    expect(args).toContain(path.join(taskDir("abc123", "3"), "screen.mp4"));
    expect(args).toContain(path.join(taskDir("abc123", "3"), "video.mp4"));
  });

  it("finds the audio file with ogg fallback extension", () => {
    allFilesPresent({ screen: "webm", video: "webm", audio: "ogg" });

    checkAndStitch("abc123", "4");
    expect(mockSpawn).toHaveBeenCalledTimes(1);

    const args: string[] = mockSpawn.mock.calls[0][1];
    expect(args).toContain(path.join(taskDir("abc123", "4"), "audio.ogg"));
  });

  it("calls unref on the spawned process so it does not block the event loop", () => {
    allFilesPresent();

    checkAndStitch("abc123", "1");
    expect(fakeProc.unref).toHaveBeenCalled();
  });

  it("handles a spawn error (e.g. ffmpeg not installed) without throwing", () => {
    allFilesPresent();

    checkAndStitch("abc123", "1");

    expect(() => {
      fakeProc.emit("error", new Error("ffmpeg: command not found"));
    }).not.toThrow();
  });
});
