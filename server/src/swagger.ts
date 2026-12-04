import swaggerJSDoc from "swagger-jsdoc";

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "H18A Date Backend API",
      version: "1.0.0",
      description: "Backend API docs of H18A Date project.",
    },
    servers: [
      {
        url: "http://localhost:3001",
        description: "Local server",
      },
    ],
    tags: [
      { name: "Health", description: "Server health" },
      { name: "Sessions", description: "session endpoint" },
      { name: "Recordings", description: "check recording uploads" },
      { name: "Tracking", description: "Tracking and metrics" },
      { name: "Auth", description: "Login" },
    ],
    components: {
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            error: { type: "string", example: "missing field" },
          },
          required: ["error"],
        },
        SuccessStatusResponse: {
          type: "object",
          properties: {
            status: { type: "string", example: "ok" },
          },
          required: ["status"],
        },
        LoginRequest: {
          type: "object",
          properties: {
            password: { type: "string", example: "123456" },
          },
          required: ["password"],
        },
        LoginResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string", example: "No password" },
          },
        },
        TaskMediaUploadResponse: {
          type: "object",
          properties: {
            status: { type: "string", example: "ok" },
            session: { type: "string", example: "session_2026-04-16T12-00-00" },
            task: { type: "string", example: "task1" },
            file: { type: "string", example: "screen.webm" },
            path: {
              type: "string",
              example: "sessions/session_2026-04-16T12-00-00/task1/screen.webm",
            },
          },
        },
        SaveSessionRequest: {
          type: "object",
          properties: {
            sessionId: { type: "string", example: "2026-04-16T12-00-00" },
            task1: { type: "object", additionalProperties: true },
          },
        },
        SaveSessionResponse: {
          type: "object",
          properties: {
            status: { type: "string", example: "ok" },
            session: { type: "string", example: "session_2026-04-16T12-00-00" },
          },
        },
        SessionTaskSummary: {
          type: "object",
          properties: {
            name: { type: "string", example: "task1" },
            hasJson: { type: "boolean", example: true },
            hasMedia: { type: "boolean", example: true },
          },
        },
        SessionSummary: {
          type: "object",
          properties: {
            id: { type: "string", example: "session_2026-04-16T12-00-00" },
            status: {
              type: "string",
              enum: ["complete", "incomplete", "corrupted", "invalid"],
              example: "complete",
            },
            savedAt: {
              type: "string",
              format: "date-time",
              nullable: true,
              example: "2026-04-16T02:05:31.000Z",
            },
            tasks: {
              type: "array",
              items: { $ref: "#/components/schemas/SessionTaskSummary" },
            },
          },
        },
        SessionsListResponse: {
          type: "object",
          properties: {
            sessions: {
              type: "array",
              items: { $ref: "#/components/schemas/SessionSummary" },
            },
          },
        },
        DeleteSessionResponse: {
          type: "object",
          properties: {
            status: { type: "string", example: "ok" },
            message: { type: "string", example: "session deleted" },
          },
        },
        MouseEvent: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: ["move", "click", "scroll"],
              example: "move",
            },
            x: { type: "number", example: 512 },
            y: { type: "number", example: 340 },
            t: { type: "number", example: 1713230000000 },
            button: { type: "number", nullable: true, example: 0 },
          },
          required: ["type", "t"],
        },
        UploadMouseTrackingRequest: {
          type: "object",
          properties: {
            sessionId: { type: "string", example: "2026-04-16T12-00-00" },
            taskNumber: { type: "string", example: "1" },
            events: {
              type: "array",
              items: { $ref: "#/components/schemas/MouseEvent" },
            },
          },
          required: ["sessionId", "taskNumber", "events"],
        },
        TaskMetricsResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            path: {
              type: "string",
              example: "sessions/session_2026-04-16T12-00-00/task1/task1_metrics.json",
            },
          },
        },
      },
    },
  },
  apis: ["./src/app.ts", "./src/controllers/*.ts", "./src/routes/*.ts"],
});