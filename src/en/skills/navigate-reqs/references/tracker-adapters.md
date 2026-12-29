# Reading per tracker

Read `.qa/CONFIG.md` → Tracker. If `Type` is `none`, don't use this file: the input is pasted text or a file.

This skill **only reads**. Writing to a tracker (comments, subtasks, linked issues) is `qa-document`'s job, with the human's OK.

If `.qa/integrations/tracker.md` exists, read it, and it wins over what is below: it has this team's exact tools and names.

Tool names change depending on the connected MCP. Use the operations below with whatever tools you have; if you have none, ask for the content.

## ID resolution

1. If the human passes a URL, extract the native ID.
2. If they pass a bare number and CONFIG has a default prefix, prepend it.
3. If they pass a bare number and there is no prefix, ask.
4. Never assume a neighboring project.

## Jira

- Site / cloudId: resolve once per session, don't hardcode. If there are several sites, pick the one with the CONFIG project.
- Issue: read by key, with `summary`, `description`, `issuetype`, `parent`, `labels`, acceptance criteria (they may live in a dedicated field).
- Parent / epic: `parent` field (new hierarchy) or an "Epic Link" field (old projects: locate it once and don't repeat the exploration).
- Wiki links: the parent's remote links.
- If the AC field doesn't show up, request all fields once to find it.

## GitHub Issues

- Reading: number + repo (from CONFIG or the URL). Include comments if the description refers to them.
- Parent: "sub-issues" or the parent issue's checklist, if the team uses them.

## Linear

- Reading: identifier (`ENG-123`), with project and cycle if relevant.
- Parent: `parent` / project.

## Azure DevOps

- Reading: work item id, with `System.Description` and `Microsoft.VSTS.Common.AcceptanceCriteria`.
- Parent: `Hierarchy-Reverse` link.

## If access fails

Don't simulate the ticket. Ask to paste title + description + AC. The analysis continues with source `pasted text` and this is noted in the header.
