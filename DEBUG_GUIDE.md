## Debugging Tools in VS Code (Recommended Usage)

For our Sudoku cognitive load analysis web app, we should be using VS Code’s built-in debugging tools to make troubleshooting faster and more systematic. This aligns with good engineering practices around monitoring, logging, and debugging.

### 1. VS Code Debugger (Frontend + Backend)

We should set up proper debug configurations using `launch.json` so we can run and debug both the frontend and backend directly inside VS Code.

- **Backend (Node.js)**  
  Run the server in debug mode instead of using plain `npm run dev`.  
  This lets you pause execution, step through code, and inspect variables.

- **Frontend (Browser - React/Vite)**  
  Use the Chrome/Edge debugger extension or built-in browser debugging to:
  - Set breakpoints in React components
  - Debug event handlers and state changes

### 2. Breakpoints

Breakpoints are the most important debugging tool.

- Click next to a line number to pause execution at that line
- Use them to:
  - Check if code is being reached
  - Inspect logic step-by-step
  - Debug async flows (very useful for API calls and timers)

Tip: Don’t spam breakpoints everywhere - place them at key logic points.

### 3. Step Controls

When paused at a breakpoint, use:

- **Step Over (F10)** - go to next line
- **Step Into (F11)** - go inside function calls
- **Step Out (Shift+F11)** - exit current function

This is especially useful for:
- Tracing API request flows
- Understanding complex logic (e.g. Sudoku validation, timers, event tracking)

### 4. Variable Inspection

While paused, you can inspect:

- Local variables
- Function arguments
- Object state (e.g. React state, request bodies)

Use:
- Hover over variables
- Variables panel in the debugger
- Watch expressions for specific values

This is very useful for:
- Checking correctness of Sudoku grid state
- Verifying cognitive load metrics being recorded
- Debugging incorrect API payloads

### 5. Debug Console

Instead of using `console.log` everywhere:

- Use the **Debug Console** to:
  - Evaluate expressions in real time
  - Inspect variables manually
  - Run small snippets during a paused state

Example:
```js
grid[3][4]
