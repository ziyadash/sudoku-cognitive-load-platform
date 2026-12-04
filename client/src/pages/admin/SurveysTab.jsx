import { useState, useEffect } from "react";

// Default owner links — these are the built-in MS Forms management URLs.
// To update the defaults, change the `defaultUrl` values here.
// Users can also override them without touching source code via the admin UI
// (Surveys tab → Microsoft Forms — Owner Links), which persists to server/config.json
// via PUT /config/owner-links.
const OWNER_LINK_FIELDS = [
  { key: "pre_experiment", label: "Pre-Experiment Questionnaire",  defaultUrl: "" },
  { key: "task_1",         label: "Task 1 Questionnaire",          defaultUrl: "" },
  { key: "task_2",         label: "Task 2 Questionnaire",          defaultUrl: "" },
  { key: "task_3",         label: "Task 3 Questionnaire",          defaultUrl: "" },
  { key: "task_4",         label: "Task 4 Questionnaire",          defaultUrl: "" },
  { key: "post_experiment",label: "Post-Experiment Questionnaire", defaultUrl: "" },
];

const FORM_KEYS  = ["pre_experiment", "task_1", "task_2", "task_3", "task_4", "post_experiment"];
const FORM_SHORT = { pre_experiment: "Pre", task_1: "T1", task_2: "T2", task_3: "T3", task_4: "T4", post_experiment: "Post" };

// Converts a pasted URL with real pre-fill values into a {sessionId}/{participantId}
// template. Detects the first two non-id query params and replaces their values.
// If the URL already contains {sessionId} it is returned unchanged.
function normalizeToTemplate(url) {
  if (!url || url.includes("{sessionId}")) return url;
  try {
    const qIdx = url.indexOf("?");
    if (qIdx === -1) return url;
    const base = url.slice(0, qIdx);
    const params = url.slice(qIdx + 1).split("&");
    let prefillCount = 0;
    const normalized = params.map((param) => {
      const eqIdx = param.indexOf("=");
      if (eqIdx === -1) return param;
      const key = param.slice(0, eqIdx);
      if (key === "id") return param;
      prefillCount++;
      if (prefillCount === 1) return `${key}={sessionId}`;
      if (prefillCount === 2) return `${key}={participantId}`;
      return param;
    });
    return base + "?" + normalized.join("&");
  } catch {
    return url;
  }
}

const SURVEY_URL_FIELDS = [
  { key: "pre_survey",  label: "Pre-Experiment Survey" },
  { key: "survey_1",   label: "Task 1 Survey" },
  { key: "survey_2",   label: "Task 2 Survey" },
  { key: "survey_3",   label: "Task 3 Survey" },
  { key: "survey_4",   label: "Task 4 Survey" },
  { key: "post_survey", label: "Post-Experiment Survey" },
];

export default function SurveysTab() {
  const [isDocker, setIsDocker] = useState(false);
  const [importDir, setImportDir] = useState(null);
  const [ingestLoading, setIngestLoading] = useState(false);
  const [ingestResults, setIngestResults] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const emptyUrls = Object.fromEntries(SURVEY_URL_FIELDS.map(({ key }) => [key, ""]));
  const [urlDraft, setUrlDraft] = useState(emptyUrls);
  const [urlSaveStatus, setUrlSaveStatus] = useState(null); // "saved" | "error" | null

  const emptyOwnerLinks = Object.fromEntries(OWNER_LINK_FIELDS.map(({ key }) => [key, ""]));
  const [ownerLinkDraft, setOwnerLinkDraft] = useState(emptyOwnerLinks);
  const [ownerLinkSaveStatus, setOwnerLinkSaveStatus] = useState(null); // "saved" | "error" | null

  useEffect(() => {
    fetch("http://localhost:3001/config/data-dir")
      .then((r) => r.json())
      .then((d) => setIsDocker(!!d.isDocker))
      .catch(() => {});
    fetch("http://localhost:3001/config/surveys")
      .then((r) => r.json())
      .then(({ surveyUrls }) => {
        if (surveyUrls && typeof surveyUrls === "object") {
          setUrlDraft((prev) => ({ ...prev, ...surveyUrls }));
        }
      })
      .catch(() => {});
    fetch("http://localhost:3001/config/owner-links")
      .then((r) => r.json())
      .then(({ ownerLinks }) => {
        if (ownerLinks && typeof ownerLinks === "object") {
          setOwnerLinkDraft((prev) => ({ ...prev, ...ownerLinks }));
        }
      })
      .catch(() => {});
  }, []);

  async function handleSaveUrls() {
    setUrlSaveStatus(null);
    const normalized = Object.fromEntries(
      Object.entries(urlDraft).map(([k, v]) => [k, normalizeToTemplate(v)])
    );
    try {
      const res = await fetch("http://localhost:3001/config/surveys", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalized),
      });
      if (!res.ok) {
        throw new Error("Server error");
      }
      setUrlSaveStatus("saved");
    } catch {
      setUrlSaveStatus("error");
    }
  }

  async function handleSaveOwnerLinks() {
    setOwnerLinkSaveStatus(null);
    try {
      const res = await fetch("http://localhost:3001/config/owner-links", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ownerLinkDraft),
      });
      if (!res.ok) throw new Error("Server error");
      setOwnerLinkSaveStatus("saved");
    } catch {
      setOwnerLinkSaveStatus("error");
    }
  }

  async function handleIngestSurveys() {
    setIngestLoading(true);
    setIngestResults(null);
    try {
      const res = await fetch("http://localhost:3001/surveys/ingest", { method: "POST" });
      const data = await res.json();
      setIngestResults(data.results);
      if (data.importDir) setImportDir(data.importDir);
    } catch (err) {
      setIngestResults([{ key: "error", xlsxName: "", status: "error", rowsIngested: 0, error: err.message }]);
    } finally {
      setIngestLoading(false);
    }
  }

  async function handleLoadSummary() {
    setSummaryLoading(true);
    try {
      const res = await fetch("http://localhost:3001/surveys");
      const data = await res.json();
      setSummaryData(data);
    } catch {
      setSummaryData(null);
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <>
      <div className="content-top">
        <h2 className="section-title">Survey Data</h2>
      </div>

      {/* ── Instructions ── */}
      <div className="settings-card" style={{ marginBottom: "24px" }}>
        <h3 className="settings-card-title">How to import survey responses</h3>
        <ol style={{ color: "#475569", fontSize: "0.95rem", lineHeight: "1.9", paddingLeft: "1.2rem", margin: 0 }}>
          <li>Open each Microsoft Forms link below and click <strong>Responses → Download as Excel</strong>.</li>
          <li>
            {isDocker ? (
              <>
                Move the downloaded files into{" "}
                <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>data/survey-imports/</code>{" "}
                inside the <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>data/</code>{" "}
                folder next to <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>docker-compose.yml</code>.{" "}
                That folder is created automatically when the server starts.
              </>
            ) : (
              <>Move the files into the <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>survey-imports/</code> folder inside your configured sessions directory.</>
            )}
            <ul style={{ marginTop: "4px", fontFamily: "monospace", fontSize: "0.88rem", color: "#334155" }}>
              <li>Pre-Experiment Questionnaire(...).xlsx</li>
              <li>Task 1 Questionnaire(...).xlsx</li>
              <li>Task 2 Questionnaire(...).xlsx</li>
              <li>Task 3 Questionnaire(...).xlsx</li>
              <li>Task 4 Questionnaire(...).xlsx</li>
              <li>Post-Experiment Questionnaire(...).xlsx</li>
            </ul>
            <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>(...) is the version number MS Forms appends — the importer handles it automatically.</span>
          </li>
          <li>Click <strong>Import Surveys</strong> below. The server will read those files and store the responses locally.</li>
          <li>Go to the <strong>Sessions</strong> tab and use the survey buttons on each session to view responses.</li>
        </ol>
      </div>

      {/* ── Survey URL configuration ── */}
      <div className="settings-card" style={{ marginBottom: "24px" }}>
        <h3 className="settings-card-title">Survey URLs</h3>
        <p style={{ color: "#7b8798", fontSize: "0.9rem", marginBottom: "8px" }}>
          Paste the MS Forms pre-fill URL for each survey point. Leave a field blank to use the built-in default.
        </p>
        <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: "16px" }}>
          Paste the URL with any real values in the session and participant fields — the system detects and replaces them automatically. Example: <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>https://forms.office.com/Pages/ResponsePage.aspx?id=YOUR_FORM_ID</code>
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {SURVEY_URL_FIELDS.map(({ key, label }) => (
            <label key={key} style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "0.9rem", color: "#334155" }}>
              {label}
              <input
                type="url"
                value={urlDraft[key]}
                onChange={(e) => setUrlDraft((prev) => ({ ...prev, [key]: e.target.value }))}
                placeholder="(leave blank for default)"
                style={{
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: "1px solid #e2e8f0",
                  fontSize: "0.85rem",
                  fontFamily: "monospace",
                  color: "#334155",
                  width: "100%",
                  boxSizing: "border-box",
                }}
              />
            </label>
          ))}
        </div>
        <div style={{ marginTop: "16px", display: "flex", alignItems: "center", gap: "12px" }}>
          <button type="button" className="side-btn" style={{ cursor: "pointer" }} onClick={handleSaveUrls}>
            Save URLs
          </button>
          {urlSaveStatus === "saved" && <span style={{ color: "#16a34a", fontSize: "0.9rem" }}>✓ Saved</span>}
          {urlSaveStatus === "error" && <span style={{ color: "#dc2626", fontSize: "0.9rem" }}>Save failed</span>}
        </div>
      </div>

      {/* ── MS Forms owner links ── */}
      <div className="settings-card" style={{ marginBottom: "24px" }}>
        <h3 className="settings-card-title">Microsoft Forms — Owner Links</h3>
        <p style={{ color: "#7b8798", fontSize: "0.9rem", marginBottom: "8px" }}>
          Use these links to manage your forms and download responses. Leave a field blank to use the built-in default.
        </p>
        <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: "16px" }}>
          Example: <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>https://forms.office.com/Pages/DesignPageV2.aspx?FormId=YOUR_FORM_ID</code>
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
          {OWNER_LINK_FIELDS.map(({ key, label, defaultUrl }) => {
            const activeUrl = ownerLinkDraft[key] || defaultUrl;
            return (
              <div key={key} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.9rem", color: "#334155" }}>{label}</span>
                  <a href={activeUrl} target="_blank" rel="noopener noreferrer" className="survey-btn" style={{ textDecoration: "none", flexShrink: 0, marginLeft: "12px" }}>
                    Open ↗
                  </a>
                </div>
                <input
                  type="url"
                  value={ownerLinkDraft[key]}
                  onChange={(e) => setOwnerLinkDraft((prev) => ({ ...prev, [key]: e.target.value }))}
                  placeholder="(leave blank for default)"
                  style={{
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                    fontSize: "0.85rem",
                    fontFamily: "monospace",
                    color: "#334155",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button type="button" className="side-btn" style={{ cursor: "pointer" }} onClick={handleSaveOwnerLinks}>
            Save Owner Links
          </button>
          {ownerLinkSaveStatus === "saved" && <span style={{ color: "#16a34a", fontSize: "0.9rem" }}>✓ Saved</span>}
          {ownerLinkSaveStatus === "error" && <span style={{ color: "#dc2626", fontSize: "0.9rem" }}>Save failed</span>}
        </div>
      </div>

      {/* ── Ingest button ── */}
      <div className="settings-card">
        <h3 className="settings-card-title">Import Surveys</h3>
        {importDir && (
          <p style={{ fontSize: "0.85rem", color: "#7b8798", marginBottom: "12px", marginTop: 0 }}>
            Looking in: <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px", color: "#334155" }}>{importDir}</code>
          </p>
        )}
        <button
          type="button"
          className="side-btn"
          style={{ marginBottom: "16px", cursor: "pointer" }}
          onClick={handleIngestSurveys}
          disabled={ingestLoading}
        >
          {ingestLoading ? "Importing..." : "Import Surveys"}
        </button>

        {ingestResults && (
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {ingestResults.map((r) => (
              <div
                key={r.key}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  fontSize: "0.9rem",
                  background: r.status === "ok" ? "#f0fdf4" : r.status === "missing" ? "#fefce8" : "#fef2f2",
                  border: `1px solid ${r.status === "ok" ? "#86efac" : r.status === "missing" ? "#fde68a" : "#fca5a5"}`,
                  color: r.status === "ok" ? "#166534" : r.status === "missing" ? "#92400e" : "#dc2626",
                }}
              >
                <span>{r.xlsxName || r.key}</span>
                <span>
                  {r.status === "ok" && `✓ ${r.rowsIngested} rows`}
                  {r.status === "missing" && (isDocker ? "Not found in data/survey-imports/" : "Not found in Downloads or survey-imports/")}
                  {r.status === "error" && `Error: ${r.error}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Response summary table ── */}
      <div className="settings-card" style={{ marginTop: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <h3 className="settings-card-title" style={{ margin: 0 }}>Response Summary</h3>
          <button
            type="button"
            className="side-btn"
            style={{ cursor: "pointer" }}
            onClick={handleLoadSummary}
            disabled={summaryLoading}
          >
            {summaryLoading ? "Loading..." : "Refresh"}
          </button>
        </div>
        <p style={{ color: "#7b8798", fontSize: "0.88rem", marginBottom: "12px" }}>
          Rows = sessions · Columns = participants · ✓ = response present for that form type
        </p>
        {summaryData && (() => {
          const bySessionParticipant = {};
          for (const key of FORM_KEYS) {
            for (const row of (summaryData[key] ?? [])) {
              const sid = String(row.sessionId ?? "").trim();
              const pid = String(row.participantId ?? "—").trim();
              if (!sid) continue;
              if (!bySessionParticipant[sid]) bySessionParticipant[sid] = {};
              if (!bySessionParticipant[sid][pid]) bySessionParticipant[sid][pid] = new Set();
              bySessionParticipant[sid][pid].add(key);
            }
          }

          const sessions = Object.keys(bySessionParticipant).sort();
          if (sessions.length === 0) {
            return <div style={{ color: "#7b8798", fontSize: "0.9rem" }}>No data found. Import surveys first.</div>;
          }

          const allParticipants = [...new Set(
            sessions.flatMap((sid) => Object.keys(bySessionParticipant[sid]))
          )].sort();

          const cellStyle = { padding: "8px 10px", textAlign: "center", fontSize: "0.82rem", borderBottom: "1px solid #f1f5f9" };
          const headerStyle = { ...cellStyle, fontWeight: 600, color: "#475569", background: "#f8fafc" };

          return (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
                <thead>
                  <tr>
                    <th style={{ ...headerStyle, textAlign: "left" }}>Session</th>
                    {allParticipants.map((pid) => (
                      <th key={pid} style={headerStyle}>P{pid}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((sid) => (
                    <tr key={sid}>
                      <td style={{ ...cellStyle, textAlign: "left", fontFamily: "monospace", color: "#334155" }}>{sid}</td>
                      {allParticipants.map((pid) => {
                        const forms = bySessionParticipant[sid]?.[pid];
                        const complete = forms && FORM_KEYS.every((k) => forms.has(k));
                        const none = !forms || forms.size === 0;
                        return (
                          <td key={pid} style={cellStyle}>
                            <span style={{
                              display: "inline-block",
                              padding: "4px 14px",
                              borderRadius: "6px",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              background: none ? "#f1f5f9" : complete ? "#dcfce7" : "#fef2f2",
                              color: none ? "#94a3b8" : complete ? "#16a34a" : "#dc2626",
                              border: `1px solid ${none ? "#e2e8f0" : complete ? "#86efac" : "#fca5a5"}`,
                            }}>
                              {none ? "—" : complete ? "Complete" : `${forms.size}/6`}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </>
  );
}
