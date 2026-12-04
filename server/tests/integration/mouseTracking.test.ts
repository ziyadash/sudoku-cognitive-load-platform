import request from "supertest";
import app from "../../src/app";

jest.mock("../../src/services/mouseTrackingService", () => ({
  saveMouseEvents: jest.fn().mockReturnValue("/fake/path/mouse_events.json"),
}));

import { saveMouseEvents } from "../../src/services/mouseTrackingService";
const mockSaveMouseEvents = saveMouseEvents as jest.Mock;

beforeEach(() => {
  mockSaveMouseEvents.mockClear();
});

describe("POST /upload-mouse-tracking", () => {
  it("returns 400 when any required field is missing", async () => {
    const res = await request(app)
      .post("/upload-mouse-tracking")
      .send({ sessionId: "abc123", taskNumber: "1" }); // missing events

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 200 with correct shape when all fields are provided", async () => {
    const events = [{ type: "click", x: 10, y: 20, t: 1000 }];
    const res = await request(app)
      .post("/upload-mouse-tracking")
      .send({ sessionId: "abc123", taskNumber: "1", events });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "ok",
      session: "session_abc123",
      task: "task1",
      events: 1,
    });
  });

  it("delegates to saveMouseEvents with the correct arguments", async () => {
    const events = [{ type: "move", x: 5, y: 10, t: 2000 }];
    await request(app)
      .post("/upload-mouse-tracking")
      .send({ sessionId: "abc123", taskNumber: "2", events });

    expect(mockSaveMouseEvents).toHaveBeenCalledWith("abc123", "2", events);
  });
});
