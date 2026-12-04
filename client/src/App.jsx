// App.jsx - Root router.
//
// Route structure:
//   /            LoginPage      - researcher login (entry point)
//   /admin       AdminPage      - settings, puzzle setup, session viewer
//   /experiment  ExperimentPage - full participant-facing experiment flow

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import ExperimentPage from "./pages/ExperimentPage.jsx";
import SystemDiagram from "./system_architecture.jsx";
import "./App.css";

function ProtectedRoute({ children }) {
  if (localStorage.getItem("authenticated") !== "true") {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
        <Route path="/experiment" element={<ExperimentPage />} />
        <Route path="/sys-arch" element={<SystemDiagram />} />
      </Routes>
    </BrowserRouter>
  );
}
