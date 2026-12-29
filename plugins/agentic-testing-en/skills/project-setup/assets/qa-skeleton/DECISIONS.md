# QA project decisions

> Log of human decisions. Entries are only appended at the end; they are never edited or deleted.
> A decision that changes another replaces it with a new entry (`Replaces: D-NNN`).
> Every entry has an owner: the human who made the decision while interacting with the agent.
> An agent is never the owner. Without a human, it is not a decision: it is an open question.
> `CONFIG.md` and `conventions/` reflect only the current state and cite the decision by its number.

## Format

```
## D-NNN — YYYY-MM-DD — <short title>
- **Decided by:** <name of the human>
- **Scope:** <setup | tracker | data | automation | ids | conventions | environments | documentation | other>
- **Decision:** <what was decided, in 1-3 lines>
- **Why:** <reason, in 1-2 lines>
- **Replaces:** <D-NNN or —>
- **Impacts:** <CONFIG § section, conventions/<file>, domain, plan — or "this case only">
- **Origin:** <setup | .qa/.tmp/<ID>/handoff-<phase>.md | conversation>
```

---

<!-- The initial setup decisions go here, starting at D-001. -->
