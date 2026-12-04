import request from "supertest";
import app from "../../src/app";

// Mock the service so no files are written to disk during integration tests.
// bc that would be annoying
jest.mock("../../src/services/videoRecordingService", () => ({
  saveVideoFile: jest.fn().mockReturnValue("/fake/path/video.webm"),
}));


// TODO: define 200, 400, etc. as CONSTANTS, AVOID MAGIC NUMBERS!!

/*
tests:
1. check missing sessionId
2. check missing taskNumber
3. check missing video file
4. returns 200 when all fields are given
5. delegates to saveVideoFile with correct arguments
*/

import { saveVideoFile } from "../../src/services/videoRecordingService";
const mockSaveVideoFile = saveVideoFile as jest.Mock;

beforeEach(() => {
  mockSaveVideoFile.mockClear();
});

describe("POST /upload-video-recording", () => {
  it("returns 400 when sessionId is missing", async () => {
    const res = await request(app)
      .post("/upload-video-recording")
      .field("taskNumber", "1")
      .attach("video", Buffer.from("data"), "recording.webm");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when taskNumber is missing", async () => {
    const res = await request(app)
      .post("/upload-video-recording")
      .field("sessionId", "abc123")
      .attach("video", Buffer.from("data"), "recording.webm");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when the video file is missing", async () => {
    const res = await request(app)
      .post("/upload-video-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "1");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 200 with correct shape when all fields are provided", async () => {
    const res = await request(app)
      .post("/upload-video-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "2")
      .attach("video", Buffer.from("fake-video"), "recording.webm");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "ok",
      session: "session_abc123",
      task: "task2",
      file: "video.webm",
    });
    expect(res.body).toHaveProperty("path");
  });

  it("delegates to saveVideoFile with the correct arguments", async () => {
    const buf = Buffer.from("fake-video");

    await request(app)
      .post("/upload-video-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "3")
      .attach("video", buf, "recording.webm");

    expect(mockSaveVideoFile).toHaveBeenCalledTimes(1);
    expect(mockSaveVideoFile).toHaveBeenCalledWith(
      "abc123",
      "3",
      expect.any(Buffer),
      "webm",
    );
  });

  it("uses mp4 extension when the uploaded file ends in .mp4", async () => {
    const res = await request(app)
      .post("/upload-video-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "4")
      .attach("video", Buffer.from("fake-video"), "recording.mp4");

    expect(res.status).toBe(200);
    expect(res.body.file).toBe("video.mp4");
    expect(mockSaveVideoFile).toHaveBeenCalledWith("abc123", "4", expect.any(Buffer), "mp4");
  });
});
