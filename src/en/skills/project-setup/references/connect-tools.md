# Connect tools: devices and test manager

How to connect the tool the team uses, **whichever it is**. The pipeline does not know brands: it asks for capabilities, and the profile in `.qa/integrations/` says how each one is done here.

| Profile | Used by | Generated in |
|---|---|---|
| `.qa/integrations/device.md` | qa-tester; explorer, implementor and diagnostic if they look at the app | Setup Block 6 |
| `.qa/integrations/test-manager.md` | qa-documenter | Setup Block 8 |

**When:** in the setup, or the first time a phase needs it and the profile is missing or says `not connected`. In that case the coordinator offers it at the gate; if the human says no, the flow continues without that tool.

---

## Common procedure

1. **Ask what the team uses.** What Step 1e detected is a proposal, not the answer.
2. **Find the way in**, in this order. Keep the first one that covers what is mandatory; they can be combined.
   1. An MCP server already connected in the session.
   2. An official MCP server for the tool, if the team wants to install it.
   3. An installed CLI.
   4. An HTTP API with its documentation (the human provides it or it is read from the official site).
   5. Importing a file by hand.
3. **Read what it actually offers:** the tool list and its schema, the `--help` or the documentation. Don't fill in a capability from memory or from the brand name: names and fields change between versions and plans.
4. **Fill in the capabilities table** with the exact name of the tool, the command or the endpoint. What does not exist goes in as `not available` and its alternative applies.
5. **Verify** (below). Without verification the profile stays `not connected`.
6. **Record the decision** in DECISIONS.md, with its owner, and cite it in CONFIG.

Rules:

- Installing a server or a CLI, or touching the MCP configuration, asks for OK: show the command or the diff first.
- Register the server in the **project** (`.mcp.json` in Claude Code, `.cursor/mcp.json` in Cursor), so the whole team gets it. Only the ones for the surfaces in use.
- A newly added server does not show up until the session is restarted and the server approved. Say so, and resume with "continue the setup from step N".
- Credentials: the profile holds the **name** of the environment variable or the path of a git-ignored file. Never the value. Don't ask for it to be pasted in the chat.

---

## Devices

A surface needs: open the app, read the screen, act, wait for a condition, **capture to a file** and go back to a clean state.

Known starting points. They are examples: any other works if it covers the capabilities.

| Surface | Usual options | Keep in mind |
|---|---|---|
| Web | Playwright MCP (`npx @playwright/mcp@latest`), Chrome DevTools MCP | Playwright MCP saves the capture if it gets a `filename`. `--isolated` starts without a previous session |
| Mobile | Maestro MCP (`maestro mcp`), Appium MCP (`npx appium-mcp@latest`), Mobile MCP (`npx @mobilenext/mobile-mcp@latest`) | The Maestro MCP capture comes back in the chat and **does not end up on disk**: use `takeScreenshot` in a flow or the system command (`adb exec-out screencap -p > file.png`, `xcrun simctl io booted screenshot file.png`). If two sessions start at the same instant, one may end up without Maestro (port clash): reconnect it with `/mcp` or restart the session |
| Desktop | Playwright MCP over CDP if the app is Electron or WebView2; a desktop control MCP | What is drawn on a canvas does not show up in the tree: note it in "What the driver cannot reach" |
| API | The environment's HTTP client (`curl`) | No MCP needed. The evidence is request and response without tokens |

With more than one device connected, ask which one is used and note its identifier. Don't pick a physical device on your own: it may be someone's phone.

**Verification:** open the app in an allowed environment, read a text on the first screen, save a capture and check that the file exists and is not empty. Only then `verified <date>`.

### Repeat a walkthrough without the agent

Optional. Fill in that row of `device.md` with the file format and the command that runs one script or the whole folder and leaves the captures where it is told to.

| Surface | Starting points | Keep in mind |
|---|---|---|
| Web | A Playwright spec, with `npx playwright test` | It needs `@playwright/test` in the repo: the MCP alone is not enough. Playwright MCP returns the code of each action it performs, which works as a draft. If the repo's configuration does not look at `.qa/`, use a separate one for the scripts |
| Mobile | A Maestro flow, with `maestro test` | Same binary as the MCP. With Appium you need a client in the repo |
| API | A script with `curl` or the HTTP client the repo already uses | It has to stop if the status or the body are not the expected ones |

Use the framework the repo already has first. Installing something just for this needs an OK. If there is no way, the row goes as `not available` and replay scripts are not offered.

**Verification:** run a minimal script (open the app, check a text, capture) and see the green, the capture on disk and a red when the expected text is changed. The command asks for permission the first time: offer to allow it.

---

## Test manager

Integration level, depending on what can be done. The pipeline works with all of them:

| Level | What it covers | What `qa-document` does |
|---|---|---|
| `full` | Create cases and report executions | Publishes both |
| `cases-only` | Create cases | Publishes cases; the execution is exported |
| `read-only` | Search | Links to existing cases; the rest is exported |
| `import` | Accept a file | Generates the file in the tool's format and the human uploads it |
| `none` | — | The versioned report stays in `.qa/<domain>/executions/` |

What to ask the team, besides the way in:

- Where is the scenario ID (`AB-01`) stored so that it can be **searched** later? Without that, every publication duplicates cases.
- How are executions grouped (cycle, run, plan, version)? Is a new one created per run, or is an open one used?
- What statuses does it have, and which one does each pipeline result map to?
- Are automated scenarios also loaded as cases?
- Is the evidence attached, or is the report enough?

For `import`, get a real export or the tool's template and copy its columns. Don't invent the format.

**Verification:** a **read** operation (search for a case or list the project) through the chosen way in. Don't create a trial case to verify: the first write is the first publication the human approves, of a single case.

With level `import` there is nothing to read: the profile stays `not connected: first import pending`. `qa-documenter` generates a trial file with a single case, the human imports it and says how it turned out. That makes it `verified <date>`. Ask then whether importing an ID again updates it or duplicates it, and note it down.
