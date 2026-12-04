import { useState, useEffect } from "react";

export default function GameSettingsTab() {
  const [startTimer, setStartTimer] = useState(() => {
    const saved = localStorage.getItem("startTimer");
    return saved === null ? true : saved === "true";
  });

  const [showTimer, setShowTimer] = useState(() => {
    const saved = localStorage.getItem("showTimer");
    return saved === null ? true : saved === "true";
  });

  const [taskTimes, setTaskTimes] = useState(() => {
    const saved = localStorage.getItem("taskTimes");
    return saved ? JSON.parse(saved) : ["8", "8", "8", "8"];
  });

  const [breakTime, setBreakTime] = useState(() => {
    const saved = localStorage.getItem("breakTime");
    return saved ? JSON.parse(saved) : "4";
  });

  const [mouseTrackingIntervalMs, setMouseTrackingIntervalMs] = useState(() => {
    return localStorage.getItem("mouseTrackingIntervalMs") || "50";
  });

  useEffect(() => { localStorage.setItem("startTimer", String(startTimer)); }, [startTimer]);
  useEffect(() => { localStorage.setItem("showTimer", String(showTimer)); }, [showTimer]);
  useEffect(() => { localStorage.setItem("taskTimes", JSON.stringify(taskTimes)); }, [taskTimes]);
  useEffect(() => { localStorage.setItem("breakTime", JSON.stringify(breakTime)); }, [breakTime]);
  useEffect(() => { localStorage.setItem("mouseTrackingIntervalMs", mouseTrackingIntervalMs); }, [mouseTrackingIntervalMs]);

  const timerInputStyle = {
    width: "64px",
    fontSize: "2rem",
    fontWeight: 700,
    border: "none",
    background: "transparent",
    color: "#1e293b",
    padding: 0,
    outline: "none",
  };

  return (
    <>
      <div className="content-top">
        <h2 className="section-title">Game Settings</h2>
      </div>

      {/* ── Display & Behaviour ── */}
      <div className="settings-card">
        <h3 className="settings-card-title">Display &amp; Behaviour</h3>

        <div className="setting-row">
          <div className="setting-text">
            <div className="setting-name">Show Timer</div>
            <div className="setting-desc">Display the countdown timer to participants.</div>
          </div>
          <button
            type="button"
            className={showTimer ? "toggle on" : "toggle off"}
            onClick={() => setShowTimer(!showTimer)}
          >
            <span className="toggle-switch" />
          </button>
        </div>

        <div className="setting-row">
          <div className="setting-text">
            <div className="setting-name">Start Timer</div>
            <div className="setting-desc">Enable or disable the countdown timer.</div>
          </div>
          <button
            type="button"
            className={startTimer ? "toggle on" : "toggle off"}
            onClick={() => setStartTimer(!startTimer)}
          >
            <span className="toggle-switch" />
          </button>
        </div>

        <div className="setting-row">
          <div className="setting-text">
            <div className="setting-name">Mouse Tracking Interval (ms)</div>
            <div className="setting-desc">
              How often mouse movement is sampled per task. Lower values produce larger files.
            </div>
          </div>
          <input
            type="number"
            min="1"
            step="1"
            value={mouseTrackingIntervalMs}
            onKeyDown={(e) => {
              if (["e", "E", "-", "+", "."].includes(e.key)) {
                e.preventDefault();
              }
            }}
            onChange={(e) => {
              if (/^\d*$/.test(e.target.value)) {
                setMouseTrackingIntervalMs(e.target.value);
              }
            }}
            onBlur={() => {
              if (!mouseTrackingIntervalMs || mouseTrackingIntervalMs == 0) {
                setMouseTrackingIntervalMs("50");
              } else {
                setMouseTrackingIntervalMs(String(Number(mouseTrackingIntervalMs)));
              }
            }}
            style={{
              width: "100px",
              padding: "10px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "16px",
            }}
          />
        </div>
      </div>

      {/* ── Timers ── */}
      <div className="settings-card">
        <h3 className="settings-card-title">Timers</h3>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
          {taskTimes.map((time, i) => (
            <div
              key={i}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "16px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                Task {i + 1}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={time}
                  onKeyDown={(e) => {
                    if (["e", "E", "-", "+", "."].includes(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) {
                      const newTimes = [...taskTimes];
                      newTimes[i] = e.target.value;
                      setTaskTimes(newTimes);
                    }
                  }}
                  onBlur={() => {
                    const newTimes = [...taskTimes];
                    if (!newTimes[i] || newTimes[i] == 0) {
                      newTimes[i] = "8";
                    } else {
                      const num = Number(newTimes[i]);
                      newTimes[i] = String(num);
                    }
                    setTaskTimes(newTimes);
                  }}
                  style={timerInputStyle}
                />
                <span style={{ fontSize: "0.9rem", color: "#94a3b8", fontWeight: 500 }}>min</span>
              </div>
            </div>
          ))}
        </div>

        <div style={{
          background: "#fffbeb",
          border: "1px solid #fcd34d",
          borderRadius: "10px",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <div>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#92400e", textTransform: "uppercase", letterSpacing: "0.07em" }}>Break</div>
            <div style={{ fontSize: "0.82rem", color: "#a16207", marginTop: "2px" }}>Between Task 2 and Task 3</div>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
            <input
              type="number"
              min="1"
              step="1"
              value={breakTime}
              onKeyDown={(e) => {
                if (["e", "E", "-", "+", "."].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              onChange={(e) => {
                if (/^\d*$/.test(e.target.value)) {
                  setBreakTime(e.target.value);
                }
              }}
              onBlur={() => {
                if (!breakTime || breakTime == 0) {
                  setBreakTime("4");
                } else {
                  setBreakTime(String(Number(breakTime)));
                }
              }}
              style={{ ...timerInputStyle, color: "#92400e" }}
            />
            <span style={{ fontSize: "0.9rem", color: "#d97706", fontWeight: 500 }}>min</span>
          </div>
        </div>
      </div>

    </>
  );
}
