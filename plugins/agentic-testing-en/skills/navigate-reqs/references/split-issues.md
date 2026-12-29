# Issues split by layer

Many teams split a feature into several tickets by layer (`FE` / `BE`, `MF` / `MB` / `BFF`, `iOS` / `Android` / `API`). It's optional and lives in CONFIG → "Issues split by layer". If that table is empty, ignore this file.

## Detection

- The title **starts** (after trimming spaces) with the tag followed by a hyphen: `MF - Title`. Case-insensitive; tolerate variable spacing (`MF- Title`, `MF -Title`).
- If the tag appears in the middle of the title, it doesn't count.
- No tag → normal flow.

## Tag scoped to this repo

1. Apply the CONFIG row: scope and framework are resolved.
2. In Metadata, the scope is a **literal** value (not `[inferred]`).
3. Save the tag in Metadata → "Layer tag": `test-planning` uses it to pick framework and folder.

## Tag scoped outside this repo

Stop and ask. No default:

```
This issue has the tag <TAG> and CONFIG says it's tested in <another place>.

How do we proceed?
1. Full analysis — same as any issue (quality gate and preparation for Gherkin).
2. Light analysis — domain context only, no gate and no test plan.
```

Save the choice.

### Light mode

- Don't apply the quality gate (don't block on missing AC or scope).
- Document what is known (summary, AC if any, context). Flows and Data can stay minimal.
- In "Notes for test-planning", verbatim: *"<TAG> in light mode — do not generate a test plan, domain context only."*
- The domain is updated anyway: the context serves sibling issues.

### Full mode

Normal flow, with the tag in Metadata.

## What this convention doesn't do

It doesn't automatically look up sibling issues of the same feature. Each issue is analyzed separately; if the human wants cross context, they ask for it.
