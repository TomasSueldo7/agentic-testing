# Sources: wiki and design

Use only the sources CONFIG → Sources declares in use. An undeclared source is not searched, even if an MCP is connected.

## Wiki (Confluence, Notion, …)

Functional documentation lives at the **epic / parent** level, not per issue. Searching by the individual issue's words gives irrelevant results.

1. **Resolve the parent** of the issue (see `tracker-adapters.md`). If the issue is an epic, use it directly.
2. **Reuse before searching:** if `.qa/<domain>/INDEX.md` → "Reference documentation" already has pages for that epic, read them by ID.
3. **Search** (if none are registered), in this order:
   - The parent's remote links pointing to the wiki.
   - Search by the parent's key and by short, distinctive terms from its title.
4. **Ambiguity:** if there is more than one plausible result, show title + space + link and ask which one applies. Don't assume the first.
5. **Register** epic, source, title and ID in the domain index's "Reference documentation", so the next issue of that epic doesn't repeat the search.
6. Mark what comes from there in the analysis as `[prd]`.

## Design (Figma or other)

### With an active MCP (CONFIG → Design: MCP)

1. From the design link in the issue or the wiki, extract the file and the frame (in Figma: `fileKey` and `node-id`, replacing `-` with `:` in the node).
2. Read the frame's screenshot and, if needed, its metadata (texts, states, variants).
3. Read only the frames the issue touches. Don't walk the whole file.
4. Mark what you extract as `[design]`.
5. Register file and frame in the domain's "Reference documentation".

If the MCP responds with a permissions or seat error, don't insist: switch to screenshot mode and warn that the CONFIG setting doesn't match the real access (it's a decision to revisit).

### With screenshots (CONFIG → Design: screenshots)

1. Ask for screenshots of the relevant frames (local file paths).
2. Read them.
3. Mark as `[design-screenshot]`.

### In every case

- Look & Feel (colors, spacing, "same as the design") doesn't generate scenarios: design is used to understand flow, states, texts and validations.
- Without design, note it under Ambiguities. Don't block unless the scope is impossible to determine.
