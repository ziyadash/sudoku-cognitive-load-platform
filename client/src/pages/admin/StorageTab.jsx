import { useState, useEffect } from "react";

export default function StorageTab() {
  const [currentDataDir, setCurrentDataDir] = useState(null);
  const [defaultDataDir, setDefaultDataDir] = useState(null);
  const [isDocker, setIsDocker] = useState(false);
  const [browseData, setBrowseData] = useState(null); // { current, parent, dirs }
  const [browseLoading, setBrowseLoading] = useState(false);
  const [storageStatus, setStorageStatus] = useState(null); // null | "saving" | "saved" | "error"
  const [storageError, setStorageError] = useState("");

  async function restoreDefault() {
    setStorageStatus("saving");
    setStorageError("");
    try {
      const res = await fetch("http://localhost:3001/config/data-dir", { method: "DELETE" });
      const data = await res.json();
      setCurrentDataDir(data.dataDir);
      setStorageStatus("saved");
      setTimeout(() => setStorageStatus(null), 3000);
    } catch (err) {
      setStorageStatus("error");
      setStorageError(err.message);
    }
  }

  async function browseTo(dirPath) {
    setBrowseLoading(true);
    try {
      const res = await fetch(
        `http://localhost:3001/config/browse?path=${encodeURIComponent(dirPath)}`
      );
      const data = await res.json();
      setBrowseData(data);
    } catch {
      setBrowseData(null);
    } finally {
      setBrowseLoading(false);
    }
  }

  async function saveDataDir(dirPath) {
    setStorageStatus("saving");
    setStorageError("");
    try {
      const res = await fetch("http://localhost:3001/config/data-dir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataDir: dirPath }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStorageStatus("error");
        setStorageError(data.error ?? "Unknown error");
      } else {
        setCurrentDataDir(data.dataDir);
        setStorageStatus("saved");
        setTimeout(() => setStorageStatus(null), 3000);
      }
    } catch (err) {
      setStorageStatus("error");
      setStorageError(err.message);
    }
  }

  useEffect(() => {
    async function load() {
      const res = await fetch("http://localhost:3001/config/data-dir").then((r) => r.json()).catch(() => null);
      if (!res) return;
      setCurrentDataDir(res.dataDir);
      setDefaultDataDir(res.defaultDataDir);
      const docker = !!res.isDocker;
      setIsDocker(docker);
      if (!docker) {
        await browseTo(res.dataDir ?? "/");
      }
    }
    void load();
  }, []);

  return (
    <>
      <div className="content-top">
        <h2 className="section-title">Storage Location</h2>
      </div>

      {/* Current path */}
      <div className="settings-card" style={{ marginBottom: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <h3 className="settings-card-title" style={{ margin: 0 }}>Current sessions folder</h3>
          {defaultDataDir && currentDataDir !== defaultDataDir && (
            <button
              type="button"
              className="side-btn"
              style={{ fontSize: "0.85rem", padding: "6px 12px" }}
              disabled={storageStatus === "saving"}
              onClick={restoreDefault}
            >
              Restore Default
            </button>
          )}
        </div>
        <div style={{
          fontFamily: "monospace",
          fontSize: "0.95rem",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
          padding: "10px 14px",
          color: "#334155",
          wordBreak: "break-all",
        }}>
          {currentDataDir ?? "Loading…"}
        </div>
        {defaultDataDir && currentDataDir !== defaultDataDir && (
          <div style={{ marginTop: "6px", fontSize: "0.85rem", color: "#94a3b8" }}>
            Default: <span style={{ fontFamily: "monospace" }}>{defaultDataDir}</span>
          </div>
        )}
      </div>

      {/* Directory browser — hidden in Docker where filesystem browsing is meaningless */}
      {isDocker ? (
        <div className="settings-card" style={{ borderLeft: "4px solid #f59e0b" }}>
          <h3 className="settings-card-title">Running in Docker</h3>
          <p style={{ color: "#7b8798", fontSize: "0.9rem", marginBottom: "12px" }}>
            The folder picker is not available when running via Docker — the server can only
            see its own container filesystem, so browsing here would show container-internal
            paths that don't correspond to your machine.
          </p>
          <p style={{ color: "#334155", fontSize: "0.9rem", fontWeight: 600, marginBottom: "4px" }}>
            Accessing recordings
          </p>
          <p style={{ color: "#7b8798", fontSize: "0.9rem", marginBottom: "8px" }}>
            All session recordings (audio, video, screen capture, mouse-tracking JSON) are written
            directly into the <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>data/</code> folder
            next to <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>docker-compose.yml</code> on
            your machine — no extra steps needed. Open that folder in Finder / Explorer to find your files.
          </p>
          <p style={{ color: "#334155", fontSize: "0.9rem", fontWeight: 600, marginBottom: "4px" }}>
            Changing the host storage path
          </p>
          <p style={{ color: "#7b8798", fontSize: "0.9rem", marginBottom: "8px" }}>
            To store recordings somewhere else on your machine, edit the volume binding
            in <code style={{ fontFamily: "monospace", background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>docker-compose.yml</code> and
            change the left-hand side to any path you prefer:
          </p>
          <pre style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "10px 14px",
            fontSize: "0.88rem",
            color: "#334155",
            marginBottom: "12px",
            overflowX: "auto",
          }}>
{`volumes:
  - ./data:/app/data   # change ./data to any host path`}
          </pre>
          <p style={{ color: "#94a3b8", fontSize: "0.85rem", margin: 0 }}>
            Note: changing the path via this tab sets a path inside the container that is not bind-mounted to your machine, so those recordings would not be directly accessible from your host.
          </p>
        </div>
      ) : (
        <div className="settings-card">
          <h3 className="settings-card-title">Choose a new folder</h3>
          <p style={{ color: "#7b8798", fontSize: "0.9rem", marginBottom: "8px" }}>
            Navigate to the folder where sessions should be saved, then click{" "}
            <strong>Select this folder</strong>.
          </p>
          <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: "16px" }}>
            The folder must be outside the project repository (or git-ignored) to prevent session data from being pushed to the remote.
          </p>

          {/* Breadcrumb / current browsing location */}
          {browseData && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
              {browseData.parent !== null && (
                <button
                  type="button"
                  className="side-btn"
                  style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                  onClick={() => browseTo(browseData.parent)}
                >
                  ← Up
                </button>
              )}
              <span style={{
                fontFamily: "monospace",
                fontSize: "0.88rem",
                color: "#475569",
                background: "#f1f5f9",
                borderRadius: "6px",
                padding: "4px 10px",
                wordBreak: "break-all",
              }}>
                {browseData.current}
              </span>
            </div>
          )}

          {/* Directory listing */}
          {browseLoading && (
            <div style={{ color: "#7b8798", padding: "12px 0" }}>Loading…</div>
          )}

          {!browseLoading && browseData && browseData.dirs.length === 0 && (
            <div style={{ color: "#94a3b8", fontSize: "0.9rem", padding: "8px 0" }}>
              No subdirectories here.
            </div>
          )}

          {!browseLoading && browseData && browseData.dirs.length > 0 && (
            <div style={{
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              overflow: "hidden",
              marginBottom: "16px",
              maxHeight: "320px",
              overflowY: "auto",
            }}>
              {browseData.dirs.map((dir) => (
                <button
                  key={dir.path}
                  type="button"
                  onClick={() => browseTo(dir.path)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    width: "100%",
                    padding: "10px 14px",
                    background: "white",
                    border: "none",
                    borderBottom: "1px solid #f1f5f9",
                    cursor: "pointer",
                    textAlign: "left",
                    fontSize: "0.92rem",
                    color: "#1e293b",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "white")}
                >
                  <span style={{ fontSize: "1.1rem" }}>📁</span>
                  <span>{dir.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Select button + feedback */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="side-btn"
              style={{
                background: "#16a34a",
                color: "white",
                cursor: browseData ? "pointer" : "default",
                opacity: browseData ? 1 : 0.5,
              }}
              disabled={!browseData || storageStatus === "saving"}
              onClick={() => browseData && saveDataDir(browseData.current)}
            >
              {storageStatus === "saving" ? "Saving…" : "Select this folder"}
            </button>

            {storageStatus === "saved" && (
              <span style={{ color: "#16a34a", fontWeight: 600, fontSize: "0.95rem" }}>
                Saved! New sessions will be stored here.
              </span>
            )}
            {storageStatus === "error" && (
              <span style={{ color: "#dc2626", fontSize: "0.9rem" }}>
                Error: {storageError}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
