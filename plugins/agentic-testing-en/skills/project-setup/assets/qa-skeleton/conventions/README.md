# House conventions

Codegen rules that are true today in *this* repo. The team decides them in the setup and can change them at any time: each change leaves its entry in `.qa/DECISIONS.md`.

`test-codegen`, `test-review` and `test-diagnose` read these files after the generic adapter. On conflict, what is here wins.

- A real example (path + snippet) is worth more than a manifesto.
- Current state only. The reason behind each rule goes in DECISIONS.md (cite `D-NNN`).
- No secrets. Do not copy the framework adapter: point to what this repo does differently.
- A file in `TODO` is not mandatory: the implementor reports it in its approach and continues with the adapter.
