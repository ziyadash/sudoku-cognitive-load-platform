# P101 Style Guide

**Project 101 - Sudoku Data Collection Platform**

This document defines the coding standards for all development in the P101 project.

It ensures code is:

* consistent
* readable
* maintainable
* collaborative

Inspired by Sunswift’s C++ style guide , adapted for  **full-stack JavaScript (React + Node.js)** .

# 1. Core Principles

## 1.1 Don’t Repeat Yourself (DRY)

Avoid duplicating logic.

* Extract reusable functions/components
* Centralise shared utilities

```js
// Bad
if (user.role === "admin") { ... }
if (user.role === "admin") { ... }

// Good
const isAdmin = (user) => user.role === "admin";
```

## 1.2 Keep It Simple (KISS)

Prefer straightforward solutions.

* Avoid overengineering
* Don’t introduce abstractions prematurely

## 1.3 Single Responsibility Principle

Each unit should do  **one thing well** .

```js
// Good
function validateSudoku(grid) { ... }

// Bad
function validateAndRenderAndSave(grid) { ... }
```

## 1.4 Consistency

Follow the same style across the repo:

* naming
* formatting
* file structure

If something already exists,  **match it** .

## 1.5 Meaningful Comments

Explain  *why* , not  *what* .

```js
// Compensate for delayed user input sync
debounce(saveProgress, 300);
```

Avoid:

```js
debounce(saveProgress, 300); // debounce function
```

---

# 2. Project Structure

## 2.1 Separation of Concerns

* **Frontend** : UI + interaction only
* **Backend** : logic, storage, validation
* **Shared logic** : utilities or schemas

---

# 3. Naming Conventions

## 3.1 Variables

Use `camelCase`, descriptive.

```js
const sudokuGrid = [];
const userSessionId = "";
```

## 3.2 Functions

Use verbs.

```js
getSudokuGrid()
submitResponse()
calculateAccuracy()
```

## 3.3 React Components

Use  **PascalCase** .

```js
SudokuBoard.jsx
TimerDisplay.jsx
```

## 3.4 Files

* Components: `PascalCase.jsx`
* Utilities: `snake_case.js`
* Backend files: `snake_case.js`

---

# 4. React (Frontend) Guidelines

## 4.1 Functional Components Only

```js
function SudokuBoard() {
  return <div />;
}
```

## 4.2 Hooks

* Keep hooks at top level
* Custom hooks start with `use`

```js
useTimer()
useSudokuState()
```

## 4.3 State Management

* Keep state **local when possible**
* Lift state only when needed

## 4.4 Component Size

Keep components small.

If it’s > ~150 lines → split it.

## 4.5 Props

Destructure props.

```js
function Cell({ value, onChange }) { ... }
```

---

# 5. Backend (Node/Express)

## 5.1 Route Structure

Keep routes thin.

```js
router.post("/submit", submitController);
```

## 5.2 Controllers

Handle request/response only.

```js
async function submitController(req, res) {
  const result = await sudokuService.process(req.body);
  res.json(result);
}
```

## 5.3 Services

Contain business logic.

```js
function processSudoku(data) { ... }
```

## 5.4 Middleware

Use for:

* validation
* auth
* logging

---

# 6. Error Handling

## 6.1 Backend

Always handle errors explicitly.

```js
try {
  ...
} catch (err) {
  res.status(500).json({ error: "Internal error" });
}
```

## 6.2 Frontend

Never silently fail.

* show user feedback
* log errors for debugging

---

# 7. API Design

## 7.1 Consistent Responses

```json
{
  "success": true,
  "data": {...}
}
```

or

```json
{
  "success": false,
  "error": "Invalid input"
}
```

## 7.2 Naming

Use RESTful conventions:

```
POST /session/start
POST /response/submit
GET /session/:id
```

---

# 8. Git Workflow

## 8.1 Branching

* `main` → stable
* `develop` → integration
* feature branches → `H18ADATE-XXX-<short-description-of-feature>`

---

## 8.2 Commits

Use meaningful messages:

```
feat: add timer component
fix: correct sudoku validation bug
```

---

## 8.3 Pull Requests

* small and focused, with a CLEAR description.
* At least TWO reviewers before merge (was only one reviewer in Sprint 1, this has been updated)
* no direct pushes to main except for hotfixes

---

# 9. Code Quality

## 9.1 Linting

Follow ESLint rules.

Fix warnings before committing.

## 9.2 Formatting

* consistent spacing
* no messy diffs
* readable structure

## 9.3 Line Length

Max ~100 characters.

---

# 10. Performance Considerations

* avoid unnecessary re-renders (React)
* debounce user input where needed
* avoid heavy computation in UI thread

---

# 11. Comments

Comments should improve readability and explain intent, assumptions, or structure.
Do not use comments to restate obvious code.

## General Rules

* Write comments only when they add value
* Explain **why** something is done, not just **what** the code is doing
* Keep comments concise and clear
* Update comments when code changes
* Remove stale or misleading comments immediately

```js
// Good: explains intent
// Delay autosave slightly to avoid excessive API calls while typing
debounce(saveDraft, 300);
```

```js
// Bad: just repeats the code
// Call debounce on saveDraft
debounce(saveDraft, 300);
```

### Section Header Comments

Use section header comments sparingly to break up long files into meaningful parts.

Format:

```js
// ---------- Timer Logic ----------
```

Rules:

* Use them only when a file has multiple clear sections
* Keep wording short and descriptive
* Be consistent in formatting
* Do not overuse them in short or already-clear files

Example:

```js
// ---------- State ----------
const [timeLeft, setTimeLeft] = useState(0);
const [isRunning, setIsRunning] = useState(false);

// ---------- Handlers ----------
function handleStart() {
  setIsRunning(true);
}
```

### Documentation Comments

Use documentation comments for exported functions, reusable utilities, complex helpers, and backend controller/service functions where the interface is important.

Format:

```js
/**
 * Starts a new Sudoku session for a participant.
 *
 * @param {string} participantId - Unique participant identifier.
 * @param {string} difficulty - Selected puzzle difficulty.
 * @returns {Promise<Object>} Session metadata.
 */
async function startSession(participantId, difficulty) {
  ...
}
```

Rules:

* Use `/** ... */` format for documentation comments
* Include `@param` for function parameters when useful
* Include `@returns` when the return value is not obvious
* Include `@throws` if the function can intentionally throw
* Focus on public behaviour and expectations
* Do not document trivial private functions unless needed

### Inline Comments

Use inline comments only for non-obvious logic, edge cases, or important assumptions.

```js
// Ignore empty cell edits caused by focus transitions
if (nextValue === "" && triggeredByBlur) {
  return;
}
```

Avoid cluttering code with too many inline comments.

### TODO Comments

Use TODO comments only for genuine follow-up work.

Format:

```js
// TODO: Add backend validation for malformed session timestamps
```

Rules:

* Keep TODOs specific and actionable
* Do not leave vague comments like `// fix this`
* Prefer creating a Jira issue if the work is significant

### Prohibited Comment Patterns

Avoid:

* obvious comments
* outdated comments
* joke comments in production code
* large blocks of commented-out code

Do not do this:

```js
// increment i
i++;
```

or this:

```js
// old version below
// const result = data.map(...)
```

Deleted code should live in version control, not in the file.

---

# 11. Final Statement

All code must be:

* simple
* consistent
* maintainable
* easy for teammates to understand

When unsure:

**Choose the clearest solution that your teammates can read instantly.**
