import fs from "fs";
import path from "path";
import { saveScreenFile } from "../../src/services/screenRecordingService";

let mkdirSyncSpy: jest.SpyInstance;
let writeFileSyncSpy: jest.SpyInstance;

beforeEach(() => {
  mkdirSyncSpy = jest.spyOn(fs, "mkdirSync").mockImplementation(() => undefined);
  writeFileSyncSpy = jest.spyOn(fs, "writeFileSync").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("saveScreenFile", () => {
  it("creates the session/task directory tree", () => {
    saveScreenFile("abc123", "1", Buffer.from("x"), "webm");
    expect(mkdirSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task1")),
      { recursive: true }
    );
  });

  it("writes the buffer to screen.{ext}", () => {
    const buf = Buffer.from("fake-screen-data");
    saveScreenFile("abc123", "2", buf, "webm");
    expect(writeFileSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task2", "screen.webm")),
      buf
    );
  });

  it("returns the path to the written file", () => {
    const result = saveScreenFile("xyz", "1", Buffer.from("x"), "webm");
    expect(result).toContain(path.join("session_xyz", "task1", "screen.webm"));
  });
});
