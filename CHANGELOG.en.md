# Changelog

Versions follow [semver](https://semver.org/). The version is in `package.json` and the build puts it in the plugins, the rules and CONFIG.

## 3.0.0 — 2026-12-29

- **Plugin** for Claude Code and Cursor, in Spanish and English. The repo works as a marketplace, and zips are built too.
- **Update without starting over:** `project-setup` has a mode to update a repo that already uses the flow, or move it from a copy to the plugin, and it keeps what belongs to the project.
- **Manual execution:** `qa-tester` agent, `manual-execution` skill and an EXECUTE phase with its approval point. Scenarios that are not automated are run on the real app, with evidence.
- **Replay scripts:** when you approve a manual execution you can save a script that repeats it with one command, without the agent. Only what goes red is walked by hand.
- **Route per scenario** in the plan: automate, manual by the agent or manual by a person.
- **Integrations by capabilities** in `.qa/integrations/`: devices, test manager and tracker, with no logic tied to a brand.
- **Own license:** free to use with the author's name; modifying the package needs the author's approval.
- The repo rules go between markers with the version, so they can be replaced without touching the team's own.

## 2 — 2026-12-18

Package to copy into the repo (`agentic-testing-v2`): orchestrated pipeline with setup, diagnosis and optional documentation.
