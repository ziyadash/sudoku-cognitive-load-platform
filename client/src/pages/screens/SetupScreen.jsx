// SetupScreen.jsx - Facilitator setup screen shown before the experiment begins.
//
// The facilitator enters the session ID (pre-filled with a timestamp default)
// and the two participant IDs. Clicking "Begin Experiment" commits these values
// and advances to the instructions screen.

import { useState } from "react";
import "./Screens.css";
import "./WelcomeThankYouScreen.css";
import "./SetupScreen.css";


function generateSessionId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
         `T${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

export default function SetupScreen({ defaultSessionId, onContinue }) {
  const [sessionId, setSessionId] = useState(defaultSessionId ?? generateSessionId());
  const [participant1, setParticipant1] = useState("");
  const [participant2, setParticipant2] = useState("");
  const [error, setError] = useState("");

  const ID_REGEX = /^[A-Za-z0-9_-]{1,40}$/;

  async function handleSubmit() {
    const sid = sessionId.trim() || generateSessionId();
    const pids = [participant1.trim(), participant2.trim()];

    if (!sid || !pids[0] || !pids[1]) {
      setError("All fields are required");
      return;
    }

    if (!ID_REGEX.test(sid)) {
      setError("Session ID must be 1-40 characters and contain only {letters, numbers, - or _}");
      return;
    }

    if (!ID_REGEX.test(pids[0]) || !ID_REGEX.test(pids[1])) {
      setError("Participant IDs must be 1-40 characters and contain only {letters, numbers, - or _}");
      return;
    }

    if (pids[0] == pids[1]) {
      setError("Participant IDs must be unqiue");
      return;
    }

    try {
      const res = await fetch(`http://localhost:3001/sessions`);
      const data = await res.json();

      const sessions = data.sessions;
      const checkExists = sessions.some((session) => session.id === `session_${sid}`);
      if (checkExists) {
        setError("A session with the inputted ID already exists");
        return;
      }
    } catch {
      setError("Server error");
      return;
    }

    setError("");
    onContinue(sid, pids);
  }

  return (
    <div className="screen-page-welcome-thankyou">
      <div className="screen-card-welcome-thankyou screen-card--wide">
        <h1 className="screen-title-welcome-thankyou">Session Setup</h1>
        <p className="screen-sub">
          Enter the session and participant IDs before handing the device to participants.
        </p>

        <div className="setup-fields">
          <div className="setup-field">
            <label className="setup-label">Session ID</label>
            <input
              type="text"
              className="setup-input"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
            />
          </div>
          <div className="setup-field">
            <label className="setup-label">Participant 1 ID</label>
            <input
              type="text"
              className="setup-input"
              value={participant1}
              onChange={(e) => setParticipant1(e.target.value)}
              placeholder="e.g. P001"
            />
          </div>
          <div className="setup-field">
            <label className="setup-label">Participant 2 ID</label>
            <input
              type="text"
              className="setup-input"
              value={participant2}
              onChange={(e) => setParticipant2(e.target.value)}
              placeholder="e.g. P002"
            />
          </div>
        </div>

        {error && (
          <div style={{ color: "red", marginTop: "10px", fontSize: "14px" }}>
            {error}
          </div>
        )}

        <button className="screen-btn-welcome" onClick={handleSubmit}>
          Begin Experiment
        </button>
      </div>
    </div>
  );
}
