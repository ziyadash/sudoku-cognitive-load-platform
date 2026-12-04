// InstructionsScreen.jsx - Participant-facing instructions screen.
//
// Displayed after the researcher starts the experiment and hands
// the device to the participant. Content is placeholder text and
// should be replaced with the actual experiment instructions.

import "./Screens.css";
import "./WelcomeThankYouScreen.css"

export default function InstructionsScreen({ onContinue }) {
  return (
    <div className="screen-page-welcome-thankyou">
      <div className="screen-card-welcome-thankyou screen-card--wide">
        <h1 className="screen-title-welcome-thankyou">Welcome</h1>
        <p className="screen-sub">
          Please read the following instructions carefully before we begin.
        </p>

        <div className="instructions-body">
          <p>
            In this experiment, you will work through a series of{" "}
            <strong>Sudoku puzzles</strong>. Each puzzle is a 9×9 grid that must
            be filled so that every row, column, and 3×3 box contains the
            digits 1–9 without repetition.
          </p>
          <p>
            <strong>How to fill in a number:</strong> drag a number tile from
            the panel on the right and drop it onto the cell you want to fill.
            To erase a cell, press the Erase button.
          </p>
          <p>
            <strong>Time limit:</strong> each puzzle has a time limit shown at
            the top of the screen. When the timer runs out you will
            automatically move on to the next step - you do not need to
            complete the puzzle.
          </p>
          <p>
            <strong>Surveys:</strong> between each task you will be asked to
            complete a short survey by scanning a QR code with your phone.
            Please complete each survey before pressing the continue button.
          </p>
          <p>
            <strong>Break:</strong> there is a short break halfway through the
            experiment. Take your time and press the button when you are ready
            to continue.
          </p>
          <p>
            If you have any questions, please ask the researcher before
            pressing the button below.
          </p>
        </div>

        <button className="screen-btn-welcome" onClick={onContinue}>
          Begin Pre-Experiment Survey
        </button>
      </div>
    </div>
  );
}
