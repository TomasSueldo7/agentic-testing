# Replay scripts

A replay script repeats a walkthrough the agent already did, with one command and without spending another agent run. It lives in `.qa/<domain>/replays/<scenario-ID>.<ext>` and is versioned.

**It is not an automated test:** it does not go through review, it is not part of the suite or CI, and it does not change the scenario's route or tag. If the team wants that, the path is the `automate` route, and the script is the starting point.

The format and the command come from `.qa/integrations/device.md` → "Repeat a walkthrough without the agent". Without that row filled in, there are no replay scripts for that surface.

## What can be saved

It has to meet all of these:

- It passed in this run, walked by hand and with evidence.
- Every `Then` is checked with a text, a state or a value. "Looks aligned" can't be checked.
- Every element has a stable selector: role and name, test id or native id. Not coordinates.
- The `Given` can be prepared again without spending single-use data.
- It performs no "need prior OK" action: the script would repeat it without asking.

Whatever does not meet them is reported with its reason in one line.

## Draft — during `execute`

If CONFIG → "Replay scripts" is not `no`, save the draft of each scenario that qualifies in `.qa/.tmp/<ID>/replays/<scenario-ID>.<ext>`. It is what you already did, put into the format: don't explore the app again to write it.

- Header, as a comment: scenario ID and title, path of the `.feature`, date, version and device it was checked with.
- Before each block, the literal line of the `.feature` as a comment. That is how a later change in the scenario is detected.
- Each `Then`: an explicit check that stops the script if it is not met, and a capture with the usual evidence name.
- Wait for conditions, not fixed times.
- The URL or build and the credentials come from environment variables. If one is missing, the script stops: never a default value that points to an environment.

## Save — `TASK: save-replay`

The dispatch carries the IDs the human approved. For each one:

1. Run the draft from a clean state, with the command from `device.md`.
2. Red → fix the script, up to two attempts. If it is still red, or the product behaves differently than in the execution, don't save it: report what you saw.
3. Look at its captures: they have to show the same as the ones from the run by hand.
4. **Check that it can fail:** in a temporary copy, change the expected value of each `Then` and run it once per change. It has to go red at that `Then`. If it goes green, that check proves nothing: fix it.
5. Move it to `.qa/<domain>/replays/`. If there was one already, replace it.

Handoff: another `handoff-execution.md`, with the next suffix. Fill in the "Replay scripts" section and the command; the report does not change.

## A script that did not settle it — `execute`

The coordinator runs the scripts before dispatching. You only get the IDs the script did not settle, with the reason: `red` and the step, or `outdated`. **A red script is not a result:** walk that scenario by hand, and what you observe is what counts, with the Step 3 rules.

- It passes by hand → the result is `pass` and the script is `broken`. Leave a corrected draft and note the step.
- It fails by hand → it is a failure like any other. The script is fine: don't touch it.
- `outdated` → leave a new draft if the scenario passes.
