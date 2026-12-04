// ThankYouScreen.jsx - End-of-experiment screen.
//
// Displayed after the participant completes the post-experiment survey.
// No continue button - the researcher takes over from here.

import "./Screens.css";
import "./WelcomeThankYouScreen.css"

export default function ThankYouScreen() {
  return (
    <div className="screen-page-welcome-thankyou">
      <div className="screen-card-welcome-thankyou">
        <h1 className="screen-title-welcome-thankyou">Thank You!</h1>
        <p className="screen-sub">
          You have completed the experiment. Your responses have been recorded.
        </p>
        <p className="screen-body-text">
          Please let the researcher know you are finished.
        </p>
      </div>
    </div>
  );
}
