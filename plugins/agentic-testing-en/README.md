# Agentic Testing (English)

Agentic testing with a human in the loop. It goes from the requirement to the Gherkin plan, and from there to automated tests or a manual execution by the agent on the real app, with evidence. Every phase ends in an approval point: the agent proposes and the human decides.

Works with any framework, tracker, device driver or test manager: the setup connects them by what they can do, not by brand.

## Getting started

After installing it, in your tests repo:

```
Set up the project for agentic testing.
```

The setup detects the repo, asks questions and generates `.qa/`. It also adds the flow rules to the repo, which a plugin cannot load by itself. Then:

```
Analyze <ID> and follow the agentic testing flow.
```

## What it includes

| Agent | What it does |
|---|---|
| `qa-explorer` | Analyzes the requirement and builds the Gherkin plan |
| `qa-implementor` | Writes the tests |
| `qa-reviewer` | Reviews the code in a separate context |
| `qa-tester` | Runs scenarios by hand on the real app |
| `qa-diagnostic` | Classifies failures |
| `qa-documenter` | Documents in the tracker or test manager, if the team wants |

The coordinator is the `qa-orchestrate` skill; the configuration, `project-setup`.

## Requirements

- Claude Code or Cursor.
- To run on the real app, a driver: Playwright MCP, Maestro MCP, Appium MCP or another one. The plugin does not include it, so it takes no context in projects that do not use it. The setup registers it in each project.

The plugin ships no MCP servers or hooks, and does not connect to any service on its own.

## License

© 2026 Tomas Sueldo. It is free, including at work, with two conditions: keep the author's name and do not modify the package without the author's approval. Configuring it for your project is not modifying it. The full text is in `LICENSE`.
