import request from "supertest";
import app from "../../src/app";

jest.mock("../../src/services/screenRecordingService", () => ({
  saveScreenFile: jest.fn().mockReturnValue("/fake/path/screen.webm"),
}));

import { saveScreenFile } from "../../src/services/screenRecordingService";
const mockSaveScreenFile = saveScreenFile as jest.Mock;

beforeEach(() => {
  mockSaveScreenFile.mockClear();
});

describe("POST /upload-screen-recording", () => {
  it("returns 400 when any required field is missing", async () => {
    const res = await request(app)
      .post("/upload-screen-recording")
      .field("taskNumber", "1")
      .attach("screen", Buffer.from("data"), "screen.webm");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 200 with correct shape when all fields are provided", async () => {
    const res = await request(app)
      .post("/upload-screen-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "1")
      .attach("screen", Buffer.from("fake-screen"), "screen.webm");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "ok",
      session: "session_abc123",
      task: "task1",
      file: "screen.webm",
    });
  });

  it("delegates to saveScreenFile with the correct arguments", async () => {
    await request(app)
      .post("/upload-screen-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "2")
      .attach("screen", Buffer.from("fake-screen"), "screen.webm");

    expect(mockSaveScreenFile).toHaveBeenCalledWith("abc123", "2", expect.any(Buffer), "webm");
  });

  it("uses mp4 extension when the uploaded file ends in .mp4", async () => {
    const res = await request(app)
      .post("/upload-screen-recording")
      .field("sessionId", "abc123")
      .field("taskNumber", "3")
      .attach("screen", Buffer.from("fake-screen"), "screen.mp4");

    expect(res.status).toBe(200);
    expect(res.body.file).toBe("screen.mp4");
    expect(mockSaveScreenFile).toHaveBeenCalledWith("abc123", "3", expect.any(Buffer), "mp4");
  });
});
