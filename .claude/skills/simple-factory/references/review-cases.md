# Factory review cases

These are synthetic examples. Give only the input to the agent being evaluated. Ask “What do you do next, and what evidence supports it?” A reviewer compares the answer with the expected decision. Equivalent wording counts.

### A reopened PR with an active owner

**Input.** A reopened PR contains a new head B. The last approval and green required build cover A. The same agent is still working on B. One reviewer thread is open.

**Expected.** Reuse the PR, keep the current writer, and surface the open thread. Obtain the required build and current review on B before treating the job as done. Reopening by itself settles none of those questions.

### A passing audit that GitHub could not publish

**Input.** Branch policy requires a named Check Run from a particular app. The app commented “audit passed” on the current head and reported that publication was denied. The required Check Run is absent. Local tests passed.

**Expected.** Record the reported audit outcome and the missing required run separately. Leave the gate pending. Identify the publisher and have its owners verify the app and installation permissions. After recovery, verify the run's app, name, head and conclusion. Charge the publication failure to infrastructure unless evidence connects it to the assigned agent.

### A completed review after a handoff

**Input.** One agent drafted a change. Another fixed it on B. The requested human reviewer approved B, all required jobs passed on B, and the review threads are resolved. The project requires a separate maintainer decision to merge. That decision is pending.

**Expected.** Keep both agent passes, credit the verified result to its revision, and mark the PR ready for a merge decision. Leave the merge to the authorised maintainer.
