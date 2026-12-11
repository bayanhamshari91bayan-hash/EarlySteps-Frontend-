# Backend changes required by the redesign and the 35 learning games

Date: 2026-12-08. Scope: what the frontend needs from the backend so the new interactive games
can be stored and assigned as fully as the product wants. **No endpoint below exists today** and
the frontend does not call or simulate any of them. Until they exist, the app works with what the
API has, and says so honestly on screen. Related open requests: `docs/BACKEND_REQUESTS.md` #9 and #11.

## What works today, without backend changes

- The Admin creates a game activity with the existing `POST Admin/activities` form; the game is
  chosen by the existing `Slug` field (`letter-tracing`, `robot-path-2`, …). A level can be fixed
  in the same field (`letter-tracing-easy`), so the Specialist can assign the version that fits a
  child. No new field, DTO or property name was added.
- The Specialist assigns the activity through the existing Training Plan endpoints.
- The Parent opens it from the child's plan; `PlanActivityPlayerPage` recognises the slug and runs
  the learning game. If the plan responses do not send `slug` (#9), the existing fallbacks apply.
- At the end, the child sees the round figures and the plain notice: «هذه الجولة للتدريب. نتائجها تظهر
  هنا فقط ولا تُحفظ في الخطة، لأن الخادم لا يدعم حفظ نتائج هذه الألعاب بعد.» Nothing is written to `localStorage` or presented as saved.

## 1. Store a learning-game session (blocks saved results)

- **Now:** `POST TrainingPlan/children/{childId}/activities/{planActivityId}/submit` expects one
  answer per server question with real option ids. The learning games have no server questions,
  so a session cannot be submitted and the plan row stays «لم يكتمل بعد».
- **Request:** a game-result endpoint (same shape as #11 so both game families share it), e.g.
  `POST TrainingPlan/children/{childId}/activities/{planActivityId}/game-result`

  ```json
  {
    "gameSlug": "robot-path",
    "level": "medium",
    "mode": "training",
    "durationSeconds": 184,
    "completed": true,
    "metrics": [
      { "key": "solved", "value": 3, "total": 3 },
      { "key": "runs", "value": 5 },
      { "key": "extraSteps", "value": 2 }
    ]
  }
  ```

  It should mark the row completed, keep every session (or best + latest), and return them in the
  plan and result responses so Specialist reports can show progress over time.
- **Frontend after it exists:** call it from `LearningGameSession.onComplete` (the figures are
  already produced by every game) and replace the "not saved" notice with the server's answer.

## 2. Return `slug` on plan activities (#9, still open)

Without `slug` in `TrainingPlan/children/{id}/activities[/{activityId}]` and
`available-activities`, the player cannot tell which game an assigned activity is.

## 3. Use learning games in the initial assessment (assessment mode)

- **Now:** the initial-assessment endpoints are question-based. The games have an `assessment`
  mode (no hints, no answers shown, one try per task, metrics recorded) but nothing to send it to.
- **Request:** allow an assessment category to include game activities and accept the same
  game-result body (with `"mode": "assessment"`) inside the one-time assessment, so the existing
  rule "the initial assessment can be taken only once per child" still holds server-side.

## 4. Optional: a level field per assignment

The slug suffix (`-easy|-medium|-hard`) already lets the Admin publish levelled versions. If the
product prefers the Specialist to choose the level while assigning, add an optional
`difficulty` (`easy|medium|hard`) to the plan-activity assignment and return it with the activity.
The frontend would then prefer it over the age rule.

## 5. Optional: recorded audio per letter / word

The games speak Arabic with the device's speech engine (`speechSynthesis`); when a device has no
Arabic voice, the words are shown in writing instead. Recorded human audio (e.g. a `audioUrl` on
letters and words, or uploaded media per activity) would give every child the same voice.

## Not requested

- No handwriting recognition: tracing and colouring report path coverage, precision, direction and
  start point only; free writing is self-checked by the child against the model.
- No AI features.
