// ExperimentPage.jsx - Experiment flow orchestrator.
//
// Owns a single stageIndex that advances whenever a screen calls
// onContinue(). Each stage maps to one screen component. The array
// STAGES is the single source of truth for the full experiment order:
//
//   instructions -> pre_survey
//   -> task_1 -> survey_1 -> task_2 -> survey_2
//   -> break
//   -> task_3 -> survey_3 -> task_4 -> survey_4
//   -> post_survey -> thank_you
//
// Session management:
//   A sessionId is generated once at mount. It is shared between:
//     - useVideoRecorder (so each task's video lands in the right folder)
//     - saveSession (so the JSON metadata lands in the same folder)
//   This ensures all data for one experiment run is co-located under
//   sessions/session_{id}/ on the server.

import { useCallback, useEffect, useState } from "react";
import { PUZZLES } from "../sudoku/puzzles";
import TaskPage from "./TaskPage";
import SetupScreen from "./screens/SetupScreen";
import InstructionsScreen from "./screens/InstructionsScreen";
import SurveyScreen from "./screens/SurveyScreen";
import BreakScreen from "./screens/BreakScreen";
import ThankYouScreen from "./screens/ThankYouScreen";
import useVideoRecorder from "../hooks/useVideoRecorder";
import useAudioRecorder from "../hooks/useAudioRecorder";
import useScreenRecorder from "../hooks/useScreenRecorder";
import useMouseTracker from "../hooks/useMouseTracker";

// Ordered list of all experiment stages.
const STAGES = [
  "setup",
  "instructions",
  "pre_survey",
  "task_1",
  "survey_1",
  "task_2",
  "survey_2",
  "break",
  "task_3",
  "survey_3",
  "task_4",
  "survey_4",
  "post_survey",
  "thank_you",
];

// Maps each task stage to the puzzle index in the PUZZLES array (0-based).
const TASK_PUZZLE_INDEX = {
  task_1: 0,
  task_2: 1,
  task_3: 2,
  task_4: 3,
};

// Maps each task stage to its display number shown to the participant.
const TASK_NUMBER = {
  task_1: 1,
  task_2: 2,
  task_3: 3,
  task_4: 4,
};

// MS Forms prefill URL templates. {sessionId} and {participantId} are replaced
// at runtime per participant. These are defaults; the admin can override them
// via Admin → Surveys → Survey URLs.
const DEFAULT_SURVEY_PREFILL_URLS = {
  pre_survey:  "",
  survey_1:    "",
  survey_2:    "",
  survey_3:    "",
  survey_4:    "",
  post_survey: "",
};

// Loads puzzles from localStorage if the researcher saved custom ones via
// the admin panel, otherwise falls back to the built-in PUZZLES array.
function loadPuzzles() {
  try {
    const stored = localStorage.getItem("customPuzzles");
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Silently fall through to defaults if parsing fails.
  }
  return PUZZLES;
}

// Generates a session ID using local time so the folder name matches the
// researcher's clock instead of UTC.
function generateSessionId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
         `T${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

// Deletes all server-side data for a session then reloads the page.
async function discardSession(sessionId) {
  try {
    await fetch(`http://localhost:3001/session/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
  } catch {
    console.log("Failed to delete server-side data");
  }
  window.location.reload();
}

// Posts session metadata to the backend once all four tasks are done.
// Passes sessionId so the backend writes into the same folder that the
// video recordings were uploaded to during the experiment.
async function saveSession(sessionId, participantIds) {
  const payload = {
    sessionId,
    participantIds,
    task1: { screen_recording: null, mouse_tracking: null, webcam: null, voice_recording: null },
    task2: { screen_recording: null, mouse_tracking: null, webcam: null, voice_recording: null },
    task3: { screen_recording: null, mouse_tracking: null, webcam: null, voice_recording: null },
    task4: { screen_recording: null, mouse_tracking: null, webcam: null, voice_recording: null },
  };

  await fetch("http://localhost:3001/save-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export default function ExperimentPage() {
  const [stageIndex, setStageIndex] = useState(0);

  // Survey URLs — starts as the hardcoded defaults, then overwritten by any
  // admin-configured values fetched from the server on mount.
  const [surveyUrls, setSurveyUrls] = useState(DEFAULT_SURVEY_PREFILL_URLS);

  useEffect(() => {
    fetch("http://localhost:3001/config/surveys")
      .then((r) => r.json())
      .then(({ surveyUrls: saved }) => {
        if (saved && typeof saved === "object") {
          setSurveyUrls({ ...DEFAULT_SURVEY_PREFILL_URLS, ...saved });
        }
      })
      .catch(() => {/* keep defaults on network error */});
  }, []);

  // Load puzzles once on mount. Wrapped in useState so loadPuzzles()
  // only runs during initial render.
  const [puzzles] = useState(loadPuzzles);

  // Session ID and participant IDs are set by the facilitator on the setup
  // screen (first stage). Initialised with defaults so the rest of the
  // component always has valid values.
  const [sessionId, setSessionId] = useState(generateSessionId);
  const [participantIds, setParticipantIds] = useState(() => ["", ""]);


  const {
    requestCamera,
    startRecording: startVideoRecording,
    stopAndUpload: stopAndUploadVideo,
    releaseCamera,
  } = useVideoRecorder();

  const {
    requestMicrophone,
    startRecording: startAudioRecording,
    stopAndUpload: stopAndUploadAudio,
    releaseMicrophone,
  } = useAudioRecorder();

  const {
    requestScreen,
    startRecording: startScreenRecording,
    stopAndUpload: stopAndUploadScreen,
    releaseScreen,
  } = useScreenRecorder();

  const { startTracking, stopAndUpload: stopAndUploadMouse } = useMouseTracker();

  // Request camera and microphone access once when the experiment page mounts.
  // Streams are cached at module level in each hook so they survive
  // re-renders and component remounts between tasks.
  // Note: requestScreen() requires a user gesture so it is called in
  // handleContinue when the participant clicks through the instructions screen.
  useEffect(() => {
    requestCamera();
    requestMicrophone();
  }, [requestCamera, requestMicrophone]);

  // Recording lifecycle - starts when entering a task stage, stops and
  // uploads when leaving it. startRecording() is synchronous (uses the
  // cached stream) so there is no async race condition with the cleanup.
  useEffect(() => {
    const stage = STAGES[stageIndex];
    if (!(stage in TASK_PUZZLE_INDEX)) return;

    const taskNumber = TASK_NUMBER[stage];

    startVideoRecording();
    startAudioRecording();
    startScreenRecording();
    startTracking();

    return () => {
      // Cleanup: fires when stageIndex changes away from this task stage.
      stopAndUploadVideo(sessionId, taskNumber);
      stopAndUploadAudio(sessionId, taskNumber);
      stopAndUploadScreen(sessionId, taskNumber);
      stopAndUploadMouse(sessionId, taskNumber);
    };
  }, [stageIndex, sessionId, startVideoRecording, startAudioRecording, startScreenRecording, startTracking, stopAndUploadVideo, stopAndUploadAudio, stopAndUploadScreen, stopAndUploadMouse]);

  // Release all streams when the session is fully done.
  useEffect(() => {
    if (STAGES[stageIndex] === "thank_you") {
      releaseCamera();
      releaseMicrophone();
      releaseScreen();
    }
  }, [stageIndex, releaseCamera, releaseMicrophone, releaseScreen]);

  // Advance to the next stage. Wrapped in useCallback so the reference is
  // stable across renders - TaskPage's timer effect depends on this function.
  // The setup screen passes (sid, pids) on its first call so the IDs are
  // committed before any recording or save logic runs.
  const handleContinue = useCallback((sid, pids) => {
    // Commit IDs from the setup screen before anything else runs.
    const resolvedSessionId = (STAGES[stageIndex] === "setup" && sid) ? sid : sessionId;
    const resolvedParticipantIds = (STAGES[stageIndex] === "setup" && pids) ? pids : participantIds;

    if (STAGES[stageIndex] === "setup") {
      setSessionId(resolvedSessionId);
      setParticipantIds(resolvedParticipantIds);
    }

    // getDisplayMedia requires a user gesture - call it here on the first
    // Continue click (instructions → pre_survey) so it runs in gesture context.
    if (STAGES[stageIndex] === "instructions") {
      requestScreen();
    }

    setStageIndex((prev) => {
      const next = prev + 1;
      if (next >= STAGES.length) return prev; // Already at the last stage.

      // Trigger session save just before the post-experiment survey so all
      // four tasks are complete by the time saveSession() is called.
      if (STAGES[next] === "post_survey") {
        saveSession(resolvedSessionId, resolvedParticipantIds).catch(console.error);
      }

      return next;
    });
  }, [sessionId, participantIds, stageIndex, requestScreen]);

  const stage = STAGES[stageIndex];

  // -- Render the correct screen for the current stage --------------------

  if (stage === "setup") {
    return (
      <SetupScreen
        defaultSessionId={sessionId}
        onContinue={(sid, pids) => handleContinue(sid, pids)}
      />
    );
  }

  if (stage === "instructions") {
    return <InstructionsScreen onContinue={handleContinue} />;
  }

  if (stage === "pre_survey") {
    return (
      <SurveyScreen
        title="Pre-Experiment Survey"
        instructions="Please scan the QR code below and complete the survey before we begin."
        surveyUrlTemplate={surveyUrls.pre_survey}
        sessionId={sessionId}
        onContinue={handleContinue}
        continueLabel="I've completed the survey"
        participantIds={participantIds}
      />
    );
  }

  // Task stages - key={stage} forces a full remount between tasks so that
  // the grid, timer, and selection state are cleanly reset each time.
  if (stage in TASK_PUZZLE_INDEX) {
    const puzzleIndex = TASK_PUZZLE_INDEX[stage];
    const taskNumber = TASK_NUMBER[stage];

    return (
      <TaskPage
        key={stage}
        taskNumber={taskNumber}
        puzzleData={puzzles[puzzleIndex] ?? PUZZLES[puzzleIndex]}
        onComplete={handleContinue}
        sessionId={sessionId}
        onDiscard={() => discardSession(sessionId)}
      />
    );
  }

  // Post-experiment survey stages (survey_1 through survey_4).
  if (stage.startsWith("survey_") && stage !== "post_survey") {
    const taskNum = stage.split("_")[1];
    return (
      <SurveyScreen
        title={`Task ${taskNum} Complete`}
        instructions="Great work! Please scan the QR code and fill in the short survey."
        surveyUrlTemplate={surveyUrls[stage]}
        sessionId={sessionId}
        onContinue={handleContinue}
        continueLabel="I've completed the survey"
        participantIds={participantIds}
      />
    );
  }

  if (stage === "break") {
    return <BreakScreen onContinue={handleContinue} />;
  }

  if (stage === "post_survey") {
    return (
      <SurveyScreen
        title="Post-Experiment Survey"
        instructions="Almost done! Please scan the QR code and complete the final survey."
        surveyUrlTemplate={surveyUrls.post_survey}
        sessionId={sessionId}
        onContinue={handleContinue}
        continueLabel="I've completed the survey"
        participantIds={participantIds}
      />
    );
  }

  if (stage === "thank_you") {
    return <ThankYouScreen />;
  }

  // Unreachable fallback.
  return null;
}
