import { Request, Response, NextFunction } from "express";
import errorHandler from "../../src/middlewares/errorHandler";

function makeRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

const req = {} as Request;
const next = jest.fn() as unknown as NextFunction;

describe("errorHandler middleware", () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses the error's status code when present", () => {
    const res = makeRes();
    const err = Object.assign(new Error("Not Found"), { status: 404 });
    errorHandler(err, req, res, next);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "Not Found" });
  });

  it("defaults to 500 when the error has no status", () => {
    const res = makeRes();
    errorHandler(new Error("Something broke"), req, res, next);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "Something broke" });
  });

  it("falls back to 'Internal Server Error' when message is empty", () => {
    const res = makeRes();
    errorHandler(new Error(""), req, res, next);
    expect(res.json).toHaveBeenCalledWith({ error: "Internal Server Error" });
  });

  it("logs err.stack via console.error", () => {
    const res = makeRes();
    const err = new Error("oops");
    errorHandler(err, req, res, next);
    expect(consoleErrorSpy).toHaveBeenCalledWith(err.stack);
  });
});
