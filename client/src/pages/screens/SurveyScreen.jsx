// SurveyScreen.jsx - Full-screen QR code survey prompt.
//
// Props:
//   title             - heading shown at the top of the card
//   instructions      - sub-text describing what the participant should do
//   surveyUrlTemplate - URL template with {sessionId} and {participantId} tokens
//   sessionId         - session ID substituted into the template
//   onContinue        - called when the participant presses the continue button
//   continueLabel     - label for the continue button
//   participantIds    - array of participant ID strings; one QR code is shown
//                       per participant with their ID substituted into the template

import { QRCodeSVG } from "qrcode.react";
import "./Screens.css";
import "./SurveyScreen.css"

// Substitutes {sessionId} and {participantId} tokens in a URL template.
// Falls back to appending sessionId after the last "=" for legacy-format URLs.
function buildSurveyUrl(template, sessionId, participantId) {
  if (!template) return template;
  if (template.includes("{sessionId}")) {
    return template
      .replace("{sessionId}", encodeURIComponent(sessionId ?? ""))
      .replace("{participantId}", encodeURIComponent(participantId ?? ""));
  }
  // Backward compat: trailing "=" style (session ID only)
  const i = template.lastIndexOf("=");
  return i === -1 ? template + (sessionId ?? "") : template.slice(0, i + 1) + encodeURIComponent(sessionId ?? "");
}

export default function SurveyScreen({
  title,
  instructions,
  surveyUrlTemplate,
  sessionId,
  onContinue,
  continueLabel,
  participantIds,
}) {
  const ids = participantIds?.filter(Boolean) ?? [];
  const showTwo = ids.length >= 2;

  return (
    <div className="screen-page-survey">
      <div className="screen-card-survey">
        <h1 className="screen-title-survey">{title}</h1>
        <p className="screen-sub">{instructions}</p>

        {surveyUrlTemplate ? (
          <div className="survey-qr-row">
            {(showTwo ? ids : [ids[0] ?? ""]).map((pid, i) => {
              const url = buildSurveyUrl(surveyUrlTemplate, sessionId, pid);
              return (
                <div className="survey-qr-item" key={i}>
                  <div className="survey-qr-wrapper">
                    <QRCodeSVG value={url} size={180} />
                  </div>
                  {pid && (
                    <span className="survey-participant-label">{pid}</span>
                  )}
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="survey-link-survey"
                  >
                    Open in new tab ↗
                  </a>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="survey-qr-wrapper">
            <div className="survey-qr-placeholder">
              <span>No survey URL configured</span>
              <span className="survey-qr-placeholder-hint">
                Set a URL in Admin → Survey Settings
              </span>
            </div>
          </div>
        )}

        <button className="screen-btn-survey" onClick={onContinue}>
          {continueLabel}
        </button>
      </div>
    </div>
  );
}
