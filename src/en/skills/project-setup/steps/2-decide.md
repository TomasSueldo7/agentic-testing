# Step 2 — Decide

Interview the team in blocks. One block per message, with what was detected already proposed as an option. Each answer is a decision: note it to write it into `DECISIONS.md` in Step 3 (owner = the human confirmed in Step 1).

Interview rules:

- If `.qa/SETUP-PROPOSAL.md` exists, each block starts from its proposal: show it with its evidence and ask confirm / change / later. Conflicts it lists are asked in the block they affect.

- Propose based on what was detected; do not ask what you already saw.
- Every "default" option is presented as a proposal, never applied without an answer.
- "Later" is a valid answer: the field stays `TODO` and is asked when a skill needs it.
- Do not add blocks of your own. If something does not fit, it goes to "Notes" of the closest block.

## Block 1 — Identity

- Language of the Gherkin scenarios.
- Product name.
- Default ticket prefix (to expand "the 123" into `PROJ-123`), or none.

## Block 2 — Tracker and sources

- Tracker: type, project, how it is accessed (detected MCP, CLI, or pasted text).
- Sources the team **will use**, one by one: wiki, design, product repo, API contracts. For each: is it used? how is it accessed?
  - Design: if Figma (or another tool) is declared with MCP and real access, it stays active for the coordinator and `qa-explorer`. If the MCP exists but the team has no seat or permissions, it is declared as "screenshots".
- Can the diagnosis (`qa-diagnostic`) read the tracker to cross-check open bugs? yes / no (proposal: no).
- Traceability target: are scenarios traced to the analyzed issue, or to a requirement the issue covers (parent, linked issue)? If a requirement, how is it found?
- Does the team split features into several tickets by layer (e.g. `FE`/`BE`, `MF`/`MB`/`BFF`)? If so: tags, what each one means, where it is tested and whether it belongs to this repo.

## Block 3 — Test layout

For each detected surface:

- Framework, `.feature` path, code path, command to run a slice by tag or ID.
- `.feature` routing: where automatable and manual ones go, per scope.
- Feature folder structure: propose `<root>/<domain>/<story>.feature` (folder = domain, file = story).
- Does the team split folders by test level (e.g. component vs E2E)? If so, one routing row per level.
- Surfaces the framework cannot drive (canvas or game engine, native OS dialogs, hardware): list them and how they show up in a requirement. Scenarios that depend on them will be `@manual`.

## Block 4 — Initial domains (optional)

- Does the team already have clear business areas (epics, modules)? If so, list the initial domains in kebab-case with one line each. If not, they are created as issues are analyzed.

## Block 5 — House conventions

For each file in `conventions/` (`naming`, `folders`, `selectors`, `data`, `waits`, `comments`):

1. Show what was inferred in Step 1 (if any).
2. Ask: do we adopt what was inferred, define it now, or leave it for later?
3. Is it mandatory for codegen?

About `data` and `comments`: they are team policies. Show the stub's example as an **example**, not as a recommendation. Do not fill in anything the team has not said.

## Block 6 — Environments and execution

- Environments and how one is chosen when running.
- Can this environment (the agent's) run tests? With what preconditions (VPN, device, seed)?
- Is the slice run in codegen and in review? (Proposal: yes, if the environment can.)

**Manual execution with devices.** Explain it before asking: whatever is not automated can be run by the agent on the real app, with evidence. It needs one driver per surface.

- Which surfaces can the agent drive, and with which tool? Show what was detected and the options in `references/connect-tools.md`. "None" is valid: those scenarios go to a checklist for a human.
- On which browser, emulator or device? If more than one is connected, the human picks.
- In which environments can it run? Production is always excluded.
- With which test accounts, and which variable or local file do they come from?
- Which actions need prior OK (payments, sending to third parties, deletions)?
- Default route for what can be automated (proposal: `automate`).
- Where does the evidence go? (Proposal: `.qa/.tmp/<ID>/evidence/`, outside git; the report is versioned. If there is no test manager and the team needs to keep the captures, let them choose a stable folder.)
- Are replay scripts saved, to repeat a manual execution without the agent? (Proposal: `offer` on each execution. It needs a way to run them per surface: "Repeat a walkthrough" in `references/connect-tools.md`.)

## Block 7 — Automation and IDs

- Tag scheme: show the tags already used in the repo's `.feature` files and map each one to a role of CONFIG → "Gherkin tags" (traceability, scenario ID, plan, type, scope, automation, team tags). Roles the team does not want are marked "no".
- Confirm the automation tags (`@auto-candidate`, `@possible-auto`, `@manual`) and the Look & Feel rule.
- ID rule (proposal: sequential per story; a number never uploaded is reused; an uploaded ID is retired). What counts as "uploaded" for this team?

## Block 8 — External documentation (optional)

Open question, without proposing a destination:

```
Does the team want to document anything outside the repo?
- What? (analysis, scenarios, run results, bugs)
- Where? (tracker, test manager such as Xray/Zephyr/TestRail, wiki, file)
- How? (comment, subtask with what name, linked issue, test case, page)
- When is it offered? (when closing a gate, only on request)
If you do not know yet, we leave it empty: the agent will not offer anything and it can be defined later.
```

**Test manager.** Ask which one the team uses, if any, and connect it with `references/connect-tools.md`: any of them works. Offer to leave it for later: it is connected at the first publication, and meanwhile executions stay in `.qa/<domain>/executions/`.

If the team declares any destination, the `qa-documenter` agent is installed in Step 3; if not, it is installed anyway but with no active destinations.

## Closing the step

Show the list of decisions made (numbered as they will be recorded, `D-001`…) and the fields that remain `TODO`. Ask for OK to generate.
