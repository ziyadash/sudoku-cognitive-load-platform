import fs from "fs";
import path from "path";
import { saveMouseEvents } from "../../src/services/mouseTrackingService";

let mkdirSyncSpy: jest.SpyInstance;
let writeFileSyncSpy: jest.SpyInstance;

beforeEach(() => {
  mkdirSyncSpy = jest.spyOn(fs, "mkdirSync").mockImplementation(() => undefined);
  writeFileSyncSpy = jest.spyOn(fs, "writeFileSync").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("saveMouseEvents", () => {
  it("creates the session/task directory tree", () => {
    saveMouseEvents("abc123", "1", []);
    expect(mkdirSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task1")),
      { recursive: true }
    );
  });

  it("writes events as JSON to mouse_events.json", () => {
    const events = [{ type: "click" as const, x: 10, y: 20, t: 1000 }];
    saveMouseEvents("abc123", "2", events);
    expect(writeFileSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining(path.join("session_abc123", "task2", "mouse_events.json")),
      JSON.stringify(events, null, 2)
    );
  });

  it("returns the path to the written file", () => {
    const result = saveMouseEvents("xyz", "1", []);
    expect(result).toContain(path.join("session_xyz", "task1", "mouse_events.json"));
  });
});
