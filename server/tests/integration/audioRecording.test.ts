import request from "supertest";
import app from "../../src/app";

// Mock the service so no files are written to disk during integration tests.
jest.mock("../../src/services/audioRecordingService", () => ({
  saveAudioFile: jest.fn().mockReturnValue("/fake/path/audio.webm"),
}));

import { saveAudioFile } from "../../src/services/audioRecordingService";
const mockSaveAudioFile = saveAudioFile as jest.Mock;

beforeEach(() => {
  mockSaveAudioFile.mockClear();
});

describe("POST /upload-audio-recording", () => {
  it("returns 400 when sessionId is missing", async () => {
    const res = await request(app)
      .post("/upload-audio-recording")
      .field("taskNumber", "1")
      .attach("audio", Buffer.from("data"), "recording.webm");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when taskNumber is missing", async () => {
    const res = await request(app)
      .post("/upload-audio-recording")
      .field("sessionId", "abc123")
      .attach("audio", Buffer.from("data"), "recording.webm");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when the audio file is missing", async () => {
    const res = await request(app)
      .post("/upload-audio-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "1");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 200 with correct shape when all fields are provided", async () => {
    const res = await request(app)
      .post("/upload-audio-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "2")
      .attach("audio", Buffer.from("fake-audio"), "recording.webm");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "ok",
      session: "session_abc123",
      task: "task2",
      file: "audio.webm",
    });
    expect(res.body).toHaveProperty("path");
  });

  it("uses ogg extension when the file is named .ogg", async () => {
    const res = await request(app)
      .post("/upload-audio-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "1")
      .attach("audio", Buffer.from("fake-audio"), "recording.ogg");

    expect(res.status).toBe(200);
    expect(res.body.file).toBe("audio.ogg");
  });

  it("delegates to saveAudioFile with the correct arguments", async () => {
    await request(app)
      .post("/upload-audio-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "3")
      .attach("audio", Buffer.from("fake-audio"), "recording.webm");

    expect(mockSaveAudioFile).toHaveBeenCalledTimes(1);
    expect(mockSaveAudioFile).toHaveBeenCalledWith(
      "abc123",
      "3",
      expect.any(Buffer),
      "webm",
    );
  });
});
