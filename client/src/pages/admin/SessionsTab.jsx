import { useState, useEffect } from "react";

const SURVEY_LABELS = {
  pre_experiment:  "Pre-Experiment",
  task_1:    "Task 1",
  task_2:    "Task 2",
  task_3:    "Task 3",
  task_4:    "Task 4",
  post_experiment: "Post-Experiment",
};

// ── Metrics helpers ───────────────────────────────────────────────────────────

function formatDuration(ms) {
  if (!ms && ms !== 0) return "—";
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function reasonBadge(reason) {
  if (reason === "solved")         return { label: "Solved",       bg: "#dcfce7", color: "#16a34a" };
  if (reason === "timer_expired")  return { label: "Time up",      bg: "#fef2f2", color: "#dc2626" };
  if (reason === "finish_button")  return { label: "Ended early",  bg: "#dbeafe", color: "#2563eb" };
  return { label: reason || "—", bg: "#f1f5f9", color: "#64748b" };
}

function AccuracyBar({ pct, correct, total }) {
  const colour = pct >= 80 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#64748b", marginBottom: "3px" }}>
        <span>Accuracy</span>
        <span>{total > 0 ? `${correct}/${total} (${pct.toFixed(0)}%)` : "—"}</span>
      </div>
      <div style={{ height: "5px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${Math.min(pct, 100)}%`, background: colour, borderRadius: "3px", transition: "width 0.4s ease" }} />
      </div>
    </div>
  );
}

function TaskMetricsCard({ taskNum, metrics, loading }) {
  const baseStyle = {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    minWidth: 0,
  };

  if (loading) {
    return (
      <div style={baseStyle}>
        <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#94a3b8" }}>Task {taskNum}</div>
        <div style={{ fontSize: "0.78rem", color: "#94a3b8" }}>Loading…</div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div style={{ ...baseStyle, background: "#f8fafc", border: "1px dashed #e2e8f0" }}>
        <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#94a3b8" }}>Task {taskNum}</div>
        <div style={{ fontSize: "0.78rem", color: "#cbd5e1" }}>No metrics saved</div>
      </div>
    );
  }

  const badge = reasonBadge(metrics.completionReason);
  const hasEditable = metrics.participantEditableSquares > 0;

  return (
    <div style={baseStyle}>
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
        <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "#1e293b" }}>Task {taskNum}</span>
        <span style={{
          fontSize: "0.7rem", fontWeight: 600, padding: "2px 7px",
          borderRadius: "4px", background: badge.bg, color: badge.color,
          whiteSpace: "nowrap",
        }}>
          {badge.label}
        </span>
      </div>

      {/* Duration */}
      <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#334155", lineHeight: 1 }}>
        {formatDuration(metrics.durationMs)}
      </div>

      {/* Accuracy bar */}
      <AccuracyBar
        pct={hasEditable ? metrics.editableAccuracyPercent : 0}
        correct={metrics.correctEditableSquares ?? 0}
        total={metrics.participantEditableSquares ?? 0}
      />

      {/* Bottom stats */}
      <div style={{ display: "flex", gap: "14px", fontSize: "0.78rem", color: "#64748b" }}>
        <span>Moves: <strong style={{ color: "#334155" }}>{metrics.moveCount ?? "—"}</strong></span>
        <span>Backtracks: <strong style={{ color: "#334155" }}>{metrics.backtrackingCount ?? "—"}</strong></span>
      </div>

      {/* Latency if available */}
      {metrics.interactionLatencySummary?.mean != null && (
        <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
          Avg latency: {(metrics.interactionLatencySummary.mean / 1000).toFixed(1)}s
          &nbsp;· p95: {(metrics.interactionLatencySummary.p95 / 1000).toFixed(1)}s
        </div>
      )}
    </div>
  );
}

function SessionOverview({ metricsData }) {
  const tasks = [1, 2, 3, 4].map(i => metricsData[`task${i}`]).filter(Boolean);
  if (tasks.length === 0) return null;

  const totalMs    = tasks.reduce((s, m) => s + (m.durationMs || 0), 0);
  const totalMoves = tasks.reduce((s, m) => s + (m.moveCount || 0), 0);
  const totalBacks = tasks.reduce((s, m) => s + (m.backtrackingCount || 0), 0);
  const accs       = tasks.filter(m => m.participantEditableSquares > 0).map(m => m.editableAccuracyPercent);
  const avgAcc     = accs.length > 0 ? accs.reduce((a, b) => a + b, 0) / accs.length : null;

  const stat = (label, value) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
      <div style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: "1rem", fontWeight: 700, color: "#334155" }}>{value}</div>
    </div>
  );

  return (
    <div style={{
      marginTop: "10px",
      background: "#f1f5f9",
      border: "1px solid #e2e8f0",
      borderRadius: "10px",
      padding: "14px 18px",
    }}>
      <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "12px" }}>
        Session Overview
      </div>
      <div style={{ display: "flex", gap: "28px", flexWrap: "wrap" }}>
        {stat("Total Time",      formatDuration(totalMs))}
        {stat("Avg Accuracy",    avgAcc != null ? `${avgAcc.toFixed(1)}%` : "—")}
        {stat("Total Moves",     totalMoves)}
        {stat("Backtracks",      totalBacks)}
        {stat("Tasks w/ Data",   `${tasks.length}/4`)}
      </div>

      {/* Mini per-task accuracy sparkline */}
      <div style={{ display: "flex", gap: "6px", marginTop: "14px", alignItems: "flex-end" }}>
        {[1, 2, 3, 4].map(i => {
          const m = metricsData[`task${i}`];
          const pct = m?.participantEditableSquares > 0 ? m.editableAccuracyPercent : null;
          const colour = pct == null ? "#e2e8f0" : pct >= 80 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444";
          const height = pct == null ? 8 : Math.max(8, (pct / 100) * 40);
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", flex: 1 }}>
              <div style={{ fontSize: "0.65rem", color: "#94a3b8" }}>
                {pct != null ? `${pct.toFixed(0)}%` : "—"}
              </div>
              <div style={{
                width: "100%", height: `${height}px`,
                background: colour, borderRadius: "3px",
                transition: "height 0.3s ease",
              }} />
              <div style={{ fontSize: "0.65rem", color: "#94a3b8" }}>T{i}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── SessionCard ───────────────────────────────────────────────────────────────

function SessionCard({ session, flagged, savedAt, statusLabel, bareId, onDelete, participantIds }) {
  const [surveyData, setSurveyData] = useState(null);
  const [surveyLoading, setSurveyLoading] = useState(false);
  const [activeSurveyKey, setActiveSurveyKey] = useState(null);
  const [deleteHovered, setDeleteHovered] = useState(false);
  const [showMetrics, setShowMetrics] = useState(false);
  const [metricsData, setMetricsData] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(false);

  async function loadSurvey(key) {
    if (activeSurveyKey === key) {
      setActiveSurveyKey(null);
      return;
    }
    setActiveSurveyKey(key);
    if (surveyData) return;
    setSurveyLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/surveys/${encodeURIComponent(bareId)}`);
      const data = await res.json();
      setSurveyData(data);
    } catch {
      setSurveyData({});
    } finally {
      setSurveyLoading(false);
    }
  }

  async function toggleMetrics() {
    if (showMetrics) {
      setShowMetrics(false);
      return;
    }
    setShowMetrics(true);
    if (metricsData) return;
    setMetricsLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/session/${encodeURIComponent(bareId)}/metrics`);
      const data = await res.json();
      setMetricsData(data);
    } catch {
      setMetricsData({});
    } finally {
      setMetricsLoading(false);
    }
  }

  const activeRows = activeSurveyKey && surveyData ? (surveyData[activeSurveyKey] ?? []) : [];
  const canShowMetrics = session.status === "complete";

  return (
    <div
      className="session-card"
      style={flagged ? { borderColor: "#fca5a5", background: "#fff8f8" } : {}}
    >
      <div className="session-top">
        <div>
          <div className="session-id">{session.id}</div>
          {participantIds && participantIds.length > 0 && (
            <div style={{ fontSize: "0.85rem", color: "#64748b", marginTop: "4px" }}>
              Participants: {participantIds.join(", ")}
            </div>
          )}
        </div>
        <div className={`status ${session.status}`}>{statusLabel}</div>
        <div className="session-actions">
          {session.status === "complete" && (
            <>
              {["pre_experiment", "task_1", "task_2", "task_3", "task_4", "post_experiment"].map((key) => (
                <button
                  key={key}
                  type="button"
                  className="survey-btn"
                  style={activeSurveyKey === key ? { background: "#3b82f6", color: "#fff" } : {}}
                  onClick={() => loadSurvey(key)}
                >
                  {SURVEY_LABELS[key]}
                </button>
              ))}
            </>
          )}
          <button
            type="button"
            style={deleteHovered ? {
              background: "#dc2626",
              color: "#fff",
              border: "1px solid #dc2626",
              borderRadius: "8px",
              padding: "10px 14px",
              fontSize: "0.95rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
            } : flagged ? {
              background: "#fef2f2",
              color: "#dc2626",
              border: "1px solid #fca5a5",
              borderRadius: "8px",
              padding: "10px 14px",
              fontSize: "0.95rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
            } : {
              background: "transparent",
              color: "#dc2626",
              border: "1px solid #fca5a5",
              borderRadius: "8px",
              padding: "10px 14px",
              fontSize: "0.95rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
            onMouseEnter={() => setDeleteHovered(true)}
            onMouseLeave={() => setDeleteHovered(false)}
            onClick={onDelete}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="session-time" style={{ marginTop: "14px" }}>
        Saved: {savedAt}
      </div>

      {canShowMetrics && (
        <div style={{ marginTop: "14px", display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={toggleMetrics}
            style={{
              fontSize: "0.82rem",
              fontWeight: 600,
              padding: "4px 12px",
              borderRadius: "6px",
              border: "1px solid #e2e8f0",
              background: showMetrics ? "#1e293b" : "#fff",
              color: showMetrics ? "#fff" : "#64748b",
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            {showMetrics ? "▲ Hide Metrics" : "▼ Metrics"}
          </button>
        </div>
      )}

      {/* ── Metrics panel ── */}
      {showMetrics && canShowMetrics && (
        <div style={{ marginTop: "14px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "10px" }}>
            {[1, 2, 3, 4].map(i => (
              <TaskMetricsCard
                key={i}
                taskNum={i}
                metrics={metricsData?.[`task${i}`] ?? null}
                loading={metricsLoading}
              />
            ))}
          </div>
          {metricsData && <SessionOverview metricsData={metricsData} />}
        </div>
      )}

      {session.status === "corrupted" && (
        <div style={{ marginTop: "12px", fontSize: "0.88rem", color: "#dc2626" }}>
          Some required data is missing for this session.
        </div>
      )}

      {session.status === "invalid" && (
        <div style={{ marginTop: "12px", fontSize: "0.88rem", color: "#dc2626" }}>
          Directory name does not match expected session format.
        </div>
      )}

      {activeSurveyKey && (
        <div style={{ marginTop: "16px", borderTop: "1px solid #e2e8f0", paddingTop: "12px" }}>
          <div style={{ fontWeight: 600, marginBottom: "8px", fontSize: "0.95rem" }}>
            {SURVEY_LABELS[activeSurveyKey]} responses for this session
          </div>
          {surveyLoading && <div style={{ color: "#7b8798" }}>Loading...</div>}
          {!surveyLoading && activeRows.length === 0 && (
            <div style={{ color: "#7b8798", fontSize: "0.9rem" }}>
              No responses found. Have you imported survey data yet? (Surveys tab → Import)
            </div>
          )}
          {!surveyLoading && activeRows.length > 0 && (() => {
            const byParticipant = {};
            for (const row of activeRows) {
              const pid = String(row.participantId || "—");
              if (!byParticipant[pid]) byParticipant[pid] = [];
              byParticipant[pid].push(row);
            }
            const participants = Object.keys(byParticipant).sort();
            const OMIT_KEYS = new Set([
              "ID", "Start time", "Completion time", "Email", "Name",
              "Last modified time", "sessionId", "participantId",
              "What is your session ID?", "What is your assigned participant ID?",
            ]);
            return (
              <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                {participants.map((pid) => (
                  <div key={pid} style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "#334155", marginBottom: "6px" }}>
                      Participant {pid}
                    </div>
                    {byParticipant[pid].map((row, i) => (
                      <div
                        key={i}
                        style={{
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          borderRadius: "8px",
                          padding: "10px 14px",
                          marginBottom: "8px",
                          fontSize: "0.85rem",
                        }}
                      >
                        {Object.entries(row)
                          .filter(([k]) => !OMIT_KEYS.has(k))
                          .map(([k, v]) => (
                            <div key={k} style={{ display: "flex", gap: "8px", marginBottom: "3px" }}>
                              <span style={{ color: "#64748b", flexShrink: 0 }}>{k}:</span>
                              <span style={{ color: "#1e293b" }}>{String(v ?? "—")}</span>
                            </div>
                          ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

// ── SessionsTab ───────────────────────────────────────────────────────────────

export default function SessionsTab() {
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState(null);

  async function fetchSessions() {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const res = await fetch("http://localhost:3001/sessions");
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      setSessions(data.sessions);
    } catch (err) {
      setSessionsError(err.message);
    } finally {
      setSessionsLoading(false);
    }
  }

  async function deleteSession(sessionId) {
    const id = sessionId.replace(/^session_/, "");
    await fetch(`http://localhost:3001/session/${id}`, { method: "DELETE" });
    fetchSessions();
  }

  useEffect(() => {
    async function load() { await fetchSessions(); }
    void load();
  }, []);

  return (
    <>
      <div className="content-top">
        <h2 className="section-title">Recorded Sessions</h2>
        <button
          type="button"
          className="side-btn"
          onClick={fetchSessions}
          disabled={sessionsLoading}
        >
          {sessionsLoading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {sessionsError && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "10px",
            padding: "14px 18px",
            color: "#dc2626",
            fontWeight: 500,
            marginBottom: "20px",
          }}
        >
          Failed to load sessions: {sessionsError}
        </div>
      )}

      {!sessionsLoading && !sessionsError && sessions.length === 0 && (
        <div style={{ color: "#7b8798", padding: "32px 0", textAlign: "center", fontSize: "1rem" }}>
          No sessions found.
        </div>
      )}

      {sessions.map((session) => {
        const flagged = ["invalid", "corrupted"].includes(session.status);
        const savedAt = session.savedAt ? new Date(session.savedAt).toLocaleString() : "Unknown";
        const statusLabel = {
          complete: "Complete",
          corrupted: "Corrupted",
          invalid: "Invalid",
        }[session.status] ?? session.status;
        const bareId = session.id.replace(/^session_/, "");

        return (
          <SessionCard
            key={session.id}
            session={session}
            flagged={flagged}
            savedAt={savedAt}
            statusLabel={statusLabel}
            bareId={bareId}
            participantIds={session.participantIds}
            onDelete={() => {
              if (window.confirm(`Delete session "${session.id}"? This cannot be undone.`)) {
                deleteSession(session.id);
              }
            }}
          />
        );
      })}
    </>
  );
}
