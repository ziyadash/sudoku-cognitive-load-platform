// AdminPage.jsx - Researcher settings and session management dashboard.
//
// Accessed at route "/admin" after the researcher logs in.
// Tabs are extracted into client/src/pages/admin/ — this file is the shell:
// header, device checks, tab bar, and routing to each tab component.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useVideoRecorder from "../hooks/useVideoRecorder";
import useScreenRecorder from "../hooks/useScreenRecorder";
import useMouseTracker from "../hooks/useMouseTracker";
import "../AdminPage.css";

import SessionsTab    from "./admin/SessionsTab";
import GameSettingsTab from "./admin/GameSettingsTab";
import SetupTab       from "./admin/SetupTab";
import SurveysTab     from "./admin/SurveysTab";
import StorageTab     from "./admin/StorageTab";

const TABS = [
  { key: "sessions", label: "Sessions" },
  { key: "settings", label: "Game Settings" },
  { key: "setup",    label: "Setup" },
  { key: "surveys",  label: "Surveys" },
  { key: "storage",  label: "Storage" },
];

export default function AdminPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("sessions");

  const { requestCamera, releaseCamera } = useVideoRecorder();
  const { requestScreen, releaseScreen } = useScreenRecorder();
  const { checkMouse } = useMouseTracker();

  // ── Device check state ────────────────────────────────────────────────────
  const [micStatus,    setMicStatus]    = useState("unknown");
  const [micError,     setMicError]     = useState("");
  const [webcamStatus, setWebcamStatus] = useState("unknown");
  const [webcamError,  setWebcamError]  = useState("");
  const [screenStatus, setScreenStatus] = useState("unknown");
  const [screenError,  setScreenError]  = useState("");
  const [mouseStatus,  setMouseStatus]  = useState("unknown");
  const [mouseError,   setMouseError]   = useState("");

  async function checkDevices() {
    setMicStatus("checking");    setMicError("");
    setWebcamStatus("checking"); setWebcamError("");
    setScreenStatus("checking"); setScreenError("");
    setMouseStatus("checking");  setMouseError("");

    const webcamOk = await requestCamera();
    if (webcamOk) { setWebcamStatus("ok"); releaseCamera(); }
    else { setWebcamStatus("error"); setWebcamError("Webcam permission denied or no camera was found."); }

    const screenOk = await requestScreen();
    if (screenOk) { setScreenStatus("ok"); releaseScreen(); }
    else { setScreenStatus("error"); setScreenError("Screen sharing permission denied or no display was available."); }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      stream.getTracks().forEach((t) => t.stop());
      setMicStatus("ok");
    } catch {
      setMicStatus("error");
      setMicError("Microphone denied.");
    }

    const mouseOk = await checkMouse();
    if (mouseOk) { setMouseStatus("ok"); }
    else { setMouseStatus("error"); setMouseError("No mouse activity detected. Move, click, or scroll to test mouse input."); }
  }

  function dotClass(status) {
    if (status === "ok")    return "device-dot device-dot--ok";
    if (status === "error") return "device-dot device-dot--error";
    return "device-dot device-dot--idle";
  }

  return (
    <div className="admin-page">

      {/* ── Header ── */}
      <div className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Joint Problem Solving Platform</p>
        </div>

        <div className="device-check-section">
          <div className="device-check-row">
            <button type="button" className="side-btn check-devices-btn" onClick={checkDevices}>
              Check Devices
            </button>

            <div className="device-status-items">
              {[
                { key: "webcam", status: webcamStatus, label: "Webcam" },
                { key: "mic",    status: micStatus,    label: "Audio" },
                { key: "screen", status: screenStatus, label: "Screen" },
                { key: "mouse",  status: mouseStatus,  label: "Mouse" },
              ].map(({ key, status, label }) => (
                <div key={key} className="device-status-item">
                  <span className={dotClass(status)} />
                  <span>{status === "checking" ? "Checking…" : label}</span>
                </div>
              ))}
            </div>
          </div>

          {(webcamError || micError || screenError || mouseError) && (
            <div className="device-error">
              {webcamError && <div>{webcamError}</div>}
              {micError    && <div>{micError}</div>}
              {screenError && <div>{screenError}</div>}
              {mouseError  && <div>{mouseError}</div>}
            </div>
          )}
        </div>

        <button type="button" className="start-experiment-btn" onClick={() => navigate("/experiment")}>
          Start Experiment
        </button>
      </div>

      {/* ── Tab bar ── */}
      <div className="admin-tabs">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={activeTab === key ? "tab curr" : "tab"}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Tab content ── */}
      <div className="admin-content">
        {activeTab === "sessions" && <SessionsTab />}
        {activeTab === "settings" && <GameSettingsTab />}
        {activeTab === "setup"    && <SetupTab />}
        {activeTab === "surveys"  && <SurveysTab />}
        {activeTab === "storage"  && <StorageTab />}
      </div>

    </div>
  );
}
