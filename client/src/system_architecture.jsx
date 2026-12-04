import { useEffect, useRef, useState } from "react";

const YELLOW = "#F5C518";
const BLUE   = "#4A90D9";
const RED    = "#E04040";
const GREEN  = "#2ECC71";
const BG     = "#0e0e0e";
const CARD   = "#1a1a1a";
const CARD2  = "#1e1e1e";
const BORDER = "#2e2e2e";
const WHITE  = "#ffffff";
const GREY   = "#b0b8c8";
const DIM    = "#7a8699";

// ── Data ─────────────────────────────────────────────────────────────────────

const frontendGroups = [
  {
    id: "auth", label: "Auth", color: YELLOW,
    components: [
      { id: "login_page", file: "LoginPage.jsx",  fn: "handleSubmit()",              endpoint: "POST /login" },
      { id: "task_pause", file: "TaskPage.jsx",   fn: "handlePausePasswordSubmit()",  endpoint: "POST /login" },
    ],
  },
  {
    id: "flow", label: "Experiment Flow", color: BLUE,
    components: [
      { id: "save_session",    file: "ExperimentPage.jsx", fn: "saveSession()",     endpoint: "POST /save-session" },
      { id: "discard_session", file: "ExperimentPage.jsx", fn: "discardSession()",  endpoint: "DELETE /session/{id}" },
      { id: "finalize_task",   file: "TaskPage.jsx",       fn: "finalizeTask()",    endpoint: "POST /task-metrics" },
      { id: "save_metrics",    file: "taskMetricsApi.js",  fn: "saveTaskMetrics()", endpoint: "POST /task-metrics" },
    ],
  },
  {
    id: "recording", label: "Recording & Tracking", color: RED,
    components: [
      { id: "video_rec",   file: "useVideoRecorder.js",  fn: "stopAndUpload()", endpoint: "POST /upload-video-recording" },
      { id: "screen_rec",  file: "useScreenRecorder.js", fn: "stopAndUpload()", endpoint: "POST /upload-screen-recording" },
      { id: "audio_rec",   file: "useAudioRecorder.js",  fn: "stopAndUpload()", endpoint: "POST /upload-audio-recording" },
      { id: "mouse_track", file: "useMouseTracker.js",   fn: "stopAndUpload()", endpoint: "POST /upload-mouse-tracking" },
    ],
  },
  {
    id: "admin", label: "Admin Dashboard", color: GREEN,
    components: [
      { id: "fetch_sessions",  file: "SessionsTab.jsx", fn: "fetchSessions()",       endpoint: "GET /sessions" },
      { id: "delete_session",  file: "SessionsTab.jsx", fn: "deleteSession()",       endpoint: "DELETE /session/{id}" },
      { id: "load_survey",     file: "SessionsTab.jsx", fn: "loadSurvey()",          endpoint: "GET /surveys/{id}" },
      { id: "ingest_surveys",  file: "SurveysTab.jsx",  fn: "handleIngestSurveys()", endpoint: "POST /surveys/ingest" },
      { id: "load_summary",    file: "SurveysTab.jsx",  fn: "handleLoadSummary()",   endpoint: "GET /surveys" },
      { id: "get_data_dir",    file: "StorageTab.jsx",  fn: "fetchCurrentDataDir()", endpoint: "GET /config/data-dir" },
      { id: "set_data_dir",    file: "StorageTab.jsx",  fn: "saveDataDir()",         endpoint: "POST /config/data-dir" },
      { id: "reset_data_dir",  file: "StorageTab.jsx",  fn: "restoreDefault()",      endpoint: "DELETE /config/data-dir" },
    ],
  },
];

const backendSections = [
  {
    label: "Auth", color: YELLOW,
    endpoints: [
      { method: "POST",   path: "/login",                   returns: "LoginResponse" },
    ],
  },
  {
    label: "Experiment Flow", color: BLUE,
    endpoints: [
      { method: "POST",   path: "/save-session",            returns: "SaveSessionResponse" },
      { method: "DELETE", path: "/session/{id}",            returns: "DeleteSessionResponse" },
      { method: "POST",   path: "/task-metrics",            returns: "TaskMetricsResponse" },
    ],
  },
  {
    label: "Recordings & Tracking", color: RED,
    endpoints: [
      { method: "POST",   path: "/upload-video-recording",  returns: "TaskMediaUploadResponse" },
      { method: "POST",   path: "/upload-screen-recording", returns: "TaskMediaUploadResponse" },
      { method: "POST",   path: "/upload-audio-recording",  returns: "TaskMediaUploadResponse" },
      { method: "POST",   path: "/upload-mouse-tracking",   returns: "TaskMediaUploadResponse" },
    ],
  },
  {
    label: "Sessions & Surveys", color: GREEN,
    endpoints: [
      { method: "GET",    path: "/sessions",                returns: "SessionsListResponse" },
      { method: "GET",    path: "/surveys/{id}",            returns: "SuccessStatusResponse" },
      { method: "POST",   path: "/surveys/ingest",          returns: "SuccessStatusResponse" },
      { method: "GET",    path: "/surveys",                 returns: "SuccessStatusResponse" },
    ],
  },
  {
    label: "Config / Storage", color: GREEN,
    endpoints: [
      { method: "GET",    path: "/config/data-dir",         returns: "SuccessStatusResponse" },
      { method: "POST",   path: "/config/data-dir",         returns: "SuccessStatusResponse" },
      { method: "DELETE", path: "/config/data-dir",         returns: "SuccessStatusResponse" },
    ],
  },
];

const dataModels = [
  { name: "LoginRequest",               fields: ["string password"],                                                                         color: YELLOW },
  { name: "LoginResponse",              fields: ["boolean success", "string message"],                                                       color: YELLOW },
  { name: "SaveSessionRequest",         fields: ["string sessionId", "object task1"],                                                        color: BLUE   },
  { name: "SaveSessionResponse",        fields: ["string status", "string session"],                                                         color: BLUE   },
  { name: "DeleteSessionResponse",      fields: ["string status", "string message"],                                                         color: BLUE   },
  { name: "TaskMetricsResponse",        fields: ["boolean success", "string path"],                                                          color: BLUE   },
  { name: "TaskMediaUploadResponse",    fields: ["string status", "string session", "string task", "string file", "string path"],            color: RED    },
  { name: "UploadMouseTrackingRequest", fields: ["string sessionId", "string taskNumber", "MouseEvent[] events"],                            color: RED    },
  { name: "MouseEvent",                 fields: ['"move"|"click"|"scroll" type', "number t", "number x", "number y", "number button"],      color: RED    },
  { name: "SessionsListResponse",       fields: ["SessionSummary[] sessions"],                                                               color: GREEN  },
  { name: "SessionSummary",             fields: ["string id", '"complete"|... status', "date-time savedAt", "SessionTaskSummary[] tasks"],   color: GREEN  },
  { name: "SessionTaskSummary",         fields: ["string name", "boolean hasJson", "boolean hasMedia"],                                      color: GREEN  },
  { name: "ErrorResponse",              fields: ["string error"],                                                                             color: DIM    },
  { name: "SuccessStatusResponse",      fields: ["string status"],                                                                            color: DIM    },
];

function methodColor(m) {
  return { GET: GREEN, POST: BLUE, DELETE: RED, PUT: YELLOW }[m] || GREY;
}

// ── Components ────────────────────────────────────────────────────────────────

function ColHeader({ children }) {
  return (
    <div style={{ fontSize: 10, color: GREY, letterSpacing: 3, textTransform: "uppercase",
                  marginBottom: 10, borderBottom: `1px solid ${BORDER}`, paddingBottom: 6 }}>
      {children}
    </div>
  );
}

function MethodBadge({ method }) {
  const c = methodColor(method);
  return (
    <span style={{ fontSize: 8, fontFamily: "monospace", padding: "1px 5px", borderRadius: 3,
                   background: `${c}22`, color: c, border: `1px solid ${c}50`,
                   minWidth: 42, textAlign: "center", display: "inline-block", flexShrink: 0 }}>
      {method}
    </span>
  );
}

function FrontendGroup({ group, getCompRef }) {
  return (
    <div style={{ border: `1px solid ${BORDER}`, borderLeft: `3px solid ${group.color}`,
                  background: CARD, borderRadius: 5, padding: "7px 9px", marginBottom: 6 }}>
      <div style={{ fontSize: 8.5, fontFamily: "monospace", color: group.color, fontWeight: 700,
                    letterSpacing: 2, marginBottom: 6, textTransform: "uppercase" }}>
        {group.label}
      </div>
      {group.components.map(c => {
        const mc = methodColor(c.endpoint.split(" ")[0]);
        return (
          <div key={c.id}
               ref={getCompRef(c.id)}
               style={{ display: "flex", alignItems: "center", gap: 5,
                        padding: "3px 6px", borderRadius: 3, marginBottom: 2,
                        background: `${group.color}0D`, border: `1px solid ${group.color}28` }}>
            <div style={{ fontSize: 8, color: DIM, fontFamily: "monospace", width: 104, flexShrink: 0 }}>{c.file}</div>
            <div style={{ fontSize: 9, color: WHITE, fontFamily: "monospace", flexGrow: 1 }}>{c.fn}</div>
            <div style={{ fontSize: 8, fontFamily: "monospace", padding: "1px 4px", borderRadius: 3,
                          background: `${mc}20`, color: mc, border: `1px solid ${mc}40`, whiteSpace: "nowrap" }}>
              {c.endpoint}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EndpointRow({ method, path, returns, color, onRef }) {
  return (
    <div ref={onRef}
         style={{ display: "flex", alignItems: "center", gap: 7,
                  padding: "4px 9px", borderRadius: 4, marginBottom: 3,
                  background: `${color}0D`, border: `1px solid ${color}30` }}>
      <MethodBadge method={method} />
      <span style={{ fontSize: 9.5, fontFamily: "monospace", color: WHITE, flexGrow: 1 }}>{path}</span>
      <span style={{ fontSize: 8, color: DIM, fontFamily: "monospace", whiteSpace: "nowrap" }}>→ {returns}</span>
    </div>
  );
}

function ModelCard({ model, onRef }) {
  return (
    <div ref={onRef}
         style={{ background: CARD2, border: `1px solid ${model.color}50`,
                  borderTop: `2px solid ${model.color}`, borderRadius: 4, padding: "6px 8px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 5 }}>
        <span style={{ fontSize: 8.5, background: `${model.color}25`, color: model.color,
                       padding: "1px 4px", borderRadius: 3, fontFamily: "monospace", fontWeight: 700 }}>T</span>
        <span style={{ fontSize: 9.5, color: WHITE, fontFamily: "monospace", fontWeight: 700 }}>{model.name}</span>
      </div>
      {model.fields.map((f, i) => {
        const parts = f.split(" ");
        const fname = parts[parts.length - 1];
        const ftype = parts.slice(0, -1).join(" ");
        const typeColor = ftype.startsWith('"') || ftype.includes("|") ? "#E8B86D" : BLUE;
        return (
          <div key={i} style={{ fontSize: 8.5, fontFamily: "monospace", color: GREY, lineHeight: 1.6 }}>
            <span style={{ color: typeColor }}>{ftype}</span>{" "}
            <span style={{ color: WHITE, fontWeight: 600 }}>{fname}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── SVG arrow markers ─────────────────────────────────────────────────────────

const ARROW_COLORS = [
  { id: "y", color: YELLOW },
  { id: "b", color: BLUE   },
  { id: "r", color: RED    },
  { id: "g", color: GREEN  },
  { id: "d", color: DIM    },
];

function colorId(c) {
  if (c === YELLOW) return "y";
  if (c === BLUE)   return "b";
  if (c === RED)    return "r";
  if (c === GREEN)  return "g";
  return "d";
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function SystemDiagram() {
  const containerRef = useRef(null);
  const compRefs     = useRef({});
  const epRefs       = useRef({});
  const modelRefs    = useRef({});
  const [svg, setSvg] = useState({ w: 0, h: 0, paths: [] });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Short delay to ensure layout is complete
    const id = requestAnimationFrame(() => {
      const cr = container.getBoundingClientRect();
      const paths = [];

      // Frontend → Backend
      frontendGroups.forEach(group => {
        group.components.forEach(comp => {
          const el1 = compRefs.current[comp.id];
          const el2 = epRefs.current[comp.endpoint];
          if (!el1 || !el2) return;
          const r1 = el1.getBoundingClientRect();
          const r2 = el2.getBoundingClientRect();
          const x1 = r1.right - cr.left;
          const y1 = (r1.top + r1.bottom) / 2 - cr.top;
          const x2 = r2.left - cr.left;
          const y2 = (r2.top + r2.bottom) / 2 - cr.top;
          const cpx = (x1 + x2) / 2;
          paths.push({
            key: `fe-${comp.id}`,
            d: `M${x1},${y1} C${cpx},${y1} ${cpx},${y2} ${x2},${y2}`,
            color: group.color,
            midX: (x1 + x2) / 2,
            midY: (y1 + y2) / 2,
            label: comp.endpoint,
          });
        });
      });

      // Backend → Data Models
      backendSections.forEach(section => {
        section.endpoints.forEach(ep => {
          const epKey = `${ep.method} ${ep.path}`;
          const el1 = epRefs.current[epKey];
          const el2 = modelRefs.current[ep.returns];
          if (!el1 || !el2) return;
          const r1 = el1.getBoundingClientRect();
          const r2 = el2.getBoundingClientRect();
          const x1 = r1.right - cr.left;
          const y1 = (r1.top + r1.bottom) / 2 - cr.top;
          const x2 = r2.left - cr.left;
          const y2 = (r2.top + r2.bottom) / 2 - cr.top;
          const cpx = (x1 + x2) / 2;
          paths.push({
            key: `be-${epKey}`,
            d: `M${x1},${y1} C${cpx},${y1} ${cpx},${y2} ${x2},${y2}`,
            color: section.color,
            midX: (x1 + x2) / 2,
            midY: (y1 + y2) / 2,
            label: ep.returns,
          });
        });
      });

      setSvg({ w: cr.width, h: cr.height, paths });
    });

    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div ref={containerRef}
         style={{ position: "relative", background: BG, fontFamily: "'Courier New', monospace",
                  color: WHITE, padding: "18px 22px", display: "inline-block", minWidth: 1340 }}>

      {/* SVG arrow overlay */}
      <svg width={svg.w} height={svg.h}
           style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none", overflow: "visible" }}>
        <defs>
          {ARROW_COLORS.map(({ id, color }) => (
            <marker key={id} id={`ah-${id}`}
                    markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto">
              <path d="M0,0 L7,3 L0,6 Z" fill={color} fillOpacity="0.85" />
            </marker>
          ))}
        </defs>
        {svg.paths.map(p => (
          <g key={p.key}>
            <path d={p.d} fill="none"
                  stroke={p.color} strokeWidth={1.2} strokeOpacity={0.45}
                  markerEnd={`url(#ah-${colorId(p.color)})`} />
            {p.label && (
              <>
                {/* dark pill background */}
                <rect
                  x={p.midX - p.label.length * 2.9}
                  y={p.midY - 6}
                  width={p.label.length * 5.8}
                  height={12}
                  rx={3}
                  fill={BG}
                  fillOpacity={0.82}
                />
                <text
                  x={p.midX} y={p.midY}
                  textAnchor="middle" dominantBaseline="middle"
                  fontSize={7.5} fill={p.color}
                  fontFamily="'Courier New', monospace"
                  fontWeight="600"
                >
                  {p.label}
                </text>
              </>
            )}
          </g>
        ))}
      </svg>

      {/* Header */}
      <div style={{ marginBottom: 14, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10,
                    display: "flex", alignItems: "center", gap: 18 }}>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 900, letterSpacing: -0.5,
                     fontFamily: "'Georgia', serif", color: WHITE }}>
          System Architecture
        </h1>
        <span style={{ fontSize: 9.5, color: YELLOW, letterSpacing: 2, textTransform: "uppercase" }}>
          H18A-DATE
        </span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 14 }}>
          {[[YELLOW,"Auth"],[BLUE,"Experiment Flow"],[RED,"Recording & Tracking"],[GREEN,"Admin Dashboard"]].map(([c,l]) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9, color: GREY }}>
              <div style={{ width: 8, height: 8, borderRadius: 2, background: c }} />{l}
            </div>
          ))}
        </div>
      </div>

      {/* Three columns */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 0 }}>

        {/* ── Frontend ── */}
        <div style={{ width: 400 }}>
          <ColHeader>⬡ Frontend · React / Vite</ColHeader>
          {frontendGroups.map(g => (
            <FrontendGroup key={g.id} group={g} getCompRef={id => el => { compRefs.current[id] = el; }} />
          ))}
        </div>

        {/* spacer for arrows */}
        <div style={{ width: 60, flexShrink: 0 }} />

        {/* ── Backend ── */}
        <div style={{ width: 360 }}>
          <ColHeader>⬡ Backend API · Node.js / Express</ColHeader>
          {backendSections.map(s => (
            <div key={s.label} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 8, color: s.color, letterSpacing: 1.5, textTransform: "uppercase",
                            marginBottom: 4, paddingLeft: 2, opacity: 0.8 }}>
                {s.label}
              </div>
              {s.endpoints.map(ep => (
                <EndpointRow key={`${ep.method} ${ep.path}`} {...ep} color={s.color}
                             onRef={el => { epRefs.current[`${ep.method} ${ep.path}`] = el; }} />
              ))}
            </div>
          ))}
        </div>

        {/* spacer for arrows */}
        <div style={{ width: 60, flexShrink: 0 }} />

        {/* ── Data Models ── */}
        <div style={{ flex: 1, minWidth: 420 }}>
          <ColHeader>⬡ Data Models · TypeScript</ColHeader>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {dataModels.map(m => (
              <ModelCard key={m.name} model={m} onRef={el => { modelRefs.current[m.name] = el; }} />
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
