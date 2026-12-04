// Global error handler — must be registered last with app.use().
// Any route/middleware that calls next(err) lands here.

import { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import { HttpError } from "../models/HttpError";

const errorHandler: ErrorRequestHandler = (
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error(err.stack);
  res.status(err.status ?? 500).json({
    error: err.message || "Internal Server Error",
  });
};

export default errorHandler;
