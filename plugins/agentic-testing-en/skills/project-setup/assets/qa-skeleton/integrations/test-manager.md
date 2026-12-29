# Integration — test manager

> How cases and executions are published in **this** team's tool, whichever it is. Read by `qa-documenter`.
> If it is missing or says `none`, executions stay in `.qa/<domain>/executions/`.

| Field | Value | Decision |
|---|---|---|
| Tool | none | |
| Project / space | — | |
| Access | — (`mcp:<server>` / `cli:<command>` / `api:<base URL>` / `file`) | |
| Credentials | — (name of the variable or local file; never the value) | |
| Level | none (`full` / `cases-only` / `read-only` / `import` / `none`) | |
| Verified | — (date and read operation used) | |
| Are automated scenarios loaded too? | TODO | |

## Capabilities

| Capability | How it is done here (tool, command, endpoint or file) | Mandatory fields | If not available |
|---|---|---|---|
| Find a case by scenario ID | TODO | | Use the plan's "Case" column; if it is empty, ask |
| Create a case | TODO | | Export to file |
| Update a case | TODO | | Export and report what changed |
| Link the case to the issue or requirement | TODO | | Put the key in the case description |
| Open an execution (cycle, run, plan) | TODO | | Export to file |
| Report the result of a case | TODO | | Export to file |
| Attach evidence to a result | TODO | | Cite the path or link in the comment |

## How a case is built

| Scenario data | Field in the tool |
|---|---|
| Scenario ID (`AB-01`) | TODO (it must be searchable) |
| Title | TODO |
| Given / When / Then | TODO |
| Issue or requirement | TODO |
| Folder or suite | TODO |
| Route (automated / manual) | TODO |

## Statuses

| Pipeline | Tool |
|---|---|
| `pass` | TODO |
| `fail` | TODO |
| `blocked` | TODO |
| `not-run` | TODO |

## Import format (only if the access is `file`)

TODO: exact columns, taken from a real export or template of the tool.
