> **Frontend workaround approved 2026-10-28:** newly uploaded content images now have a temporary
> local fallback, and missing choices may use actual previously cached content. This does not
> repair shared static-file hosting or authorize Teacher access. See `FRONTEND_CONTENT_FALLBACKS.md`.

> **2026-10-28 read-only recheck for part 4:** all five questions in the current Admin test/game
> details had options. Seven question/option image URLs still answered 404. No production records
> were changed. The screenshot's missing choices / misspelled prompt were not reproduced in that
> current content. Teacher answer details must remain subject to backend authorization. See
> `CLIENT_REVISIONS_PART4.md` for exact frontend handling.

# Backend requests

For the backend developer — **only what is still open**, re-verified live on 2026-10-16 against
`https://earlystep22.runasp.net/api/` (Swagger unchanged: 84 operations), including the checks
made for the client revisions of October 2026 (`CLIENT_REVISIONS_2026-10.md`).

**Fixed since the last list (verified live 2026-10-15, now used by the app):**

- `GET SuperAdmin/users` returns `isActive` for every user — the panel shows deactivated accounts
  and re-activates them with `PUT SuperAdmin/users/{id}`.
- `GET initial-assessment/{childId}/result` answers 403 to a specialist not assigned to the child
  (assigned specialist and Admin: 200).

**Product decisions (not requests any more):** the parent does not reopen the saved assessment
result (the Result endpoint is for staff; the app no longer calls it as Parent); records with
assessment / training results are kept (the app blocks deleting a child with results and removing
a played activity); `complete` only completes the assessment (the Result endpoint is the source of
truth); no completion date is needed; SignalR is out of scope (REST + polling); teacher feedback
works (it will be re-checked with a working Teacher account).

Production hardening (CORS, Swagger exposure, refresh tokens, notifications) is in `SECURITY.md`
and is not part of this list.

## Please fix (merge blocker)

### 1. Accounts created with `POST SuperAdmin/users` cannot log in

- **Now (re-tested 2026-10-16):** a teacher created with
  `{ fullName, email, password, role: "معلم/ة" }` → 201, but `POST Auth/login` for that account →
  empty **500** — even with a wrong password (an unknown email or a demo account with a wrong
  password gives 401), so it fails before the password check. The account has
  `emailConfirmed: false`.
- **Impact:** no Teacher can be onboarded, so the Teacher flow (dashboard, children, plan,
  feedback, chat) cannot be verified live.
- **Fix:** let staff created by the Super Admin log in (confirm the email on creation, or skip the
  confirmation check for them), or tell us the intended activation step.

## Please fix (block client-requested features)

### 2. Uploaded images are not served — every `/uploads/...` file answers 404

- **Now (2026-10-16):** creating or editing an activity icon, a question image or an option image
  works — the API stores a new path (`/uploads/activities/….png`, `/uploads/questions/….png`,
  `/uploads/question-options/….png`) and an edit without a file keeps it. But
  `GET https://earlystep22.runasp.net/uploads/…` returns **404** for every file, old and new (also
  under `/api/uploads/…`). So no image ever displays — the client's "image does not update / show".
- **Fix:** serve the upload folder as static files (e.g. `UseStaticFiles` on the folder the files
  are written to, and make sure it is deployed / persisted on the host).
- The app shows «الصورة محفوظة لكن الخادم لا يعرضها حالياً» to the admin until then.

### 3. Question options: `Order` is required on update but never stored

- **Now (2026-10-16):** `POST Admin/activities/{id}/questions` with `Options[i].Order = 1, 2, 3`
  stores `order: 0` for every option, and `PUT Admin/question-options/{id}` does not store it
  either. Yet the update requires `Order` and rejects a value used by another option ("لا يمكن
  تكرار ترتيب الخيار (Order) داخل نفس السؤال."). Sending the stored `0` therefore fails as soon as
  two options exist — this blocked editing the correct answer.
- **Fix:** store `Order` on create and update (or stop requiring a unique value that is not kept).
- The app sends each option's display position (1…n) on every option update, which the backend
  accepts today.

### 4. No endpoint lists the questions in the initial assessment

- **Now:** questions can be added (`POST initial-assessment/questions`) and removed
  (`DELETE …/questions/{id}`), but nothing returns which questions are in the assessment, so the
  admin's category → questions view cannot show a question's real membership (only what was done
  in the current session).
- **Fix:** e.g. `GET initial-assessment/questions` (or the question ids per category in
  `GET initial-assessment/categories`).

## Small improvements (not merge blockers)

| #   | Now                                                                                                                                                                                                                  | Suggested                                                                                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5   | Deleting a child with saved results (`DELETE Parent/{id}`) or removing a played plan activity → **empty 500**                                                                                                        | 400 / 409 with a message (e.g. "لا يمكن حذف طفل لديه نتائج محفوظة") — the app already blocks these actions                                            |
| 6   | `Admin/categoriesActivity` → `isInInitialAssessment` was false for categories in the assessment (2026-10-15); `Admin/categories` now follows add / remove (2026-10-16)                                               | Keep both lists consistent (the app reads membership from `initial-assessment/categories`)                                                            |
| 7   | `specialist/children` → `progressPercentage` stays 0 while the plan's `progress` is 50 / 100 (the app does not display it)                                                                                           | Use the plan progress                                                                                                                                 |
| 8   | `SuperAdmin/children` has no specialist / teacher fields                                                                                                                                                             | Optional: add `specialistName` (the panel then shows it)                                                                                              |
| 10  | The Parent gets 403 on `GET initial-assessment/{childId}/result` and no Parent endpoint says whether the assessment is completed (re-checked 2026-10-24 and 2026-11-10)                                              | Let the Parent read the result, or add `hasCompletedInitialAssessment` to `Parent/{childId}` — the plan gate then applies to the Parent automatically |
| 9   | (Re-checked 2026-11-10: still absent.) The Training Plan activity responses (`TrainingPlan/children/{id}/activities[/{activityId}]`, `available-activities`) do not include the activity `slug` (saved by the Admin) | Return `slug` — the game engines then open automatically for games (`docs/GAME_ENGINE.md`)                                                            |

## November client revision batch (2026-11-10)

### 11. No endpoint stores a real-game session

- **Now:** the five real games (`docs/GAME_ENGINE.md` §9) run on app content, without server
  questions. `POST TrainingPlan/children/{childId}/activities/{planActivityId}/submit` needs one
  answer per server question with real option ids (empty answers → 400), so a real game cannot
  be saved and its plan row stays «لم يكتمل بعد». The app never invents answers.
- **Request:** e.g. `POST TrainingPlan/children/{childId}/activities/{planActivityId}/game-result`
  with `{ difficulty, durationSeconds, correct, mistakes, completed: true }`, which marks the row
  completed (repeatable, keeping the best or latest session) and returns it in the plan / result
  responses.

### 12. The activity result has no correct answers

- **Now:** `GET …/activities/{planActivityId}/result` sends the child's options and `isCorrect`
  per question, not the correct options. The Teacher / Specialist question cards show the correct
  answer only when the child's answer is it; otherwise «لا يرسلها الخادم حالياً».
- **Request:** add `correctOptions` per question (as `initial-assessment/{id}/result` already does).

### 13. Teacher access to activity answers

- **Now:** the result endpoint answers 403 to the Teacher, who sees an explanation instead of the
  child's answers.
- **Request:** allow the assigned Teacher to read it (read-only), if the product wants teachers to
  review answers.

## Client revision batch 2026-11-14

### 14. A Teacher cannot save a note: "لا توجد خطة تدريبية لهذا الطفل مرتبطة بهذا المعلم."

- **Now (reported by the client, 2026-11-14):** the assigned Teacher opens the child (the plan is
  readable: `GET TrainingPlan/children/{childId}/activities` works for them) but
  `POST Teacher/children/{childId}/notes` answers with this message. The client confirmed in the
  database that the child is linked to that teacher.
- **Frontend check:** the request matches Swagger exactly — the child id in the path (the same id the
  plan read uses) and the JSON body `CreateTrainingPlanFeedbackRequest { content }`. There is no
  other field to send. Not reproducible here: there is still no Teacher demo account.
- **Likely cause (server):** the note endpoint looks up the plan by `TeacherId`, which is set on the
  child (`specialist/assign-teacher`) but apparently not on the existing plan — e.g. a plan created
  before the teacher was assigned. Workaround to try: assign the teacher again from the
  specialist's child page after the plan exists.
- **Request:** resolve the teacher from the child's assignment (the same rule the plan read uses),
  or keep `TrainingPlan.TeacherId` in sync when a teacher is (re)assigned.

### 15. Staff names for the Parent and the Teacher

- **Now (live 2026-11-14):** `Parent/GetMyChildren` → `{ id, fullName, age, gender, parentId }`,
  `Parent/{childId}` adds only counts; `specialist/children` has no teacher name. The app shows the
  names it really has: the Specialist page from the plan (`specialistName`, `teacherName`), the
  Teacher page the signed-in teacher, the Parent page the specialist named on the child's report
  (only once a report exists). The Parent never sees the teacher's name; the Teacher never sees the
  specialist's.
- **Request:** add `specialistName` and `teacherName` to `Parent/GetMyChildren` (or `Parent/{id}`)
  and `specialistName` to `Teacher/children` — the app shows them automatically (`childFacts`).

## Client revision batch 2026-12-09

### 16. Ready games in the initial assessment

The Admin wants to choose which ready (learning) games appear in the child's initial assessment.
The assessment API stores only categories and **questions** (`initial-assessment/categories`,
`initial-assessment/questions`); a ready game has no questions and no result contract, so the
frontend cannot store this choice nor send a game result. Needed: a way to add / remove / list
game activities (or game slugs) in the initial assessment, and an endpoint to save the game's
result for the assessment.

**Written 2026-12-09 in the backend source (`EarlyLastCode13-10`), not yet deployed:** migration
`AddInitialAssessmentGames` (two new tables only: `InitialAssessmentSelectedGames`,
`InitialAssessmentGameResults`), and

- `GET initial-assessment/games` → `{ games: [{ categoryId, gameSlug, order }] }` (Admin);
- `POST initial-assessment/games` `{ categoryId, gameSlugs: [] }` (category must be in the assessment);
- `DELETE initial-assessment/games/{categoryId}/{gameSlug}`;
- `start` → `categories[].games: [{ categoryId, gameSlug, order }]` (games-only assessments allowed);
- `POST initial-assessment/{assessmentId}/games/{gameSlug}/result` `{ categoryId, score 0–100,
correctCount?, totalCount?, durationSeconds? }` (Parent; once per game);
- `complete` needs every game played; scores are the mean of all items (question 100/0, game its
  score); the result has `categories[].games: [{ gameSlug, score, correctCount, totalCount,
durationSeconds }]`.

A slug is a ready learning game or a ready test (both in the frontend code). The frontend uses all of
it; on a server without `initial-assessment/games` (404) it keeps the Admin's choice on the browser
and says so. To go live: apply the migration (`dotnet ef database update`) and publish the backend.

## Accounts / data

- **Content:** the shared initial assessment currently has **no categories** (it had two on
  2026-10-15), so a parent's «بدء التقييم» answers "لا يوجد تقييم أولي متاح حالياً." The Admin can
  add categories again from «التقييم المبدئي» (every category is listed now). There are also no
  game activities yet (`Admin/activities/game` → `[]`).
- A **Teacher demo account** that can log in, with an assigned child — or the fix for request 1.
  (A teacher feedback item now exists live and is shown to the specialist; the Teacher's own
  screens still cannot be verified.)
- Please delete in the database (test data the API cannot remove):
  - the child **"E2E Test Child 6acf4742"** (demo parent; kept by the results rule);
  - the deactivated user **"E2E Test Teacher 6acf46e5 Edited"**;
  - two chat messages "E2E TEST MESSAGE — SAFE TO DELETE" (demo parent → demo specialist,
    2026-10-07).

## 17. Admin users: registration date (written 2026-12-10)

GET Admin/users items now carry createdAt (from ApplicationUser.CreatedAt, existing column, no migration) and the list is ordered newest first. The Admin dashboard shows the five newest accounts; until the backend is republished it says the date is not available yet.

## 18. Admin/users search by email (done 2026-12-10)

`GET Admin/users?Search=` matched only `FullName`, so searching by email found nothing. Backend
`AdminRepository.GetUsersAsync` now matches the name **or** the email (case-insensitive). No
migration. Needs the backend republished. The frontend and MSW mock already send/handle `Search`.

## 19. Specialist dashboard: plan status counts (done 2026-12-10)

`GET specialist/dashboard` now also sends `childrenWithoutPlan`, `childrenActivePlan` and
`childrenCompletedPlan` (backend `SpecialistDashboardResponse` + `SpecialistRepository.GetDashboardAsync`).
Per assigned child, from the non-cancelled plans' activities: no activity → without plan; every
activity completed → completed; otherwise active (the three add up to `عددالأطفال الكلي`). No
migration. Needs the backend republished; until then the dashboard shows only the two old cards.
Minimum child age on create is also 4 now (`ParentController.ValidateChildRequest`, same republish).

## 20. Admin reads every report — `GET Reports/all` (2026-12-10, done in the local backend, republish needed)

- `ReportsController.GetAllReports`: `[HttpGet("all")]`, `[Authorize(Roles = "Admin")]`, same item shape
  as `GET specialist/Reports` (newest first).
- `IReportRepository.GetAllReportsAsync` / `ReportRepository.GetAllReportsAsync`.
- Frontend: Admin sidebar «التقارير», table with a «الأخصائي» column, view + PDF only (no edit/delete).

## 21. Teacher dashboard stats (2026-12-10, done in the local backend, republish needed)

- `TeacherDashboardResponse` adds `childrenActivePlan`, `childrenCompletedPlan` and
  `averagePlanProgress` (0–100).
- `TeacherRepository.GetDashboardAsync` computes them from Children, TrainingPlanActivities and
  TrainingPlanFeedback (cancelled plans left out, same rules as the specialist). No migration.

## 22. Teacher children with parent and specialist names (2026-12-10, local backend, republish needed)

- `TeacherChildResponse` adds `ParentName` and `SpecialistName` (null when no specialist yet);
  `TeacherRepository.GetChildrenAsync` fills them. The teacher's child file shows both chips.

## 23. Parent child file: specialist and teacher names (2026-12-11) — DONE in backend source

`GET Parent/{childId}` (ChildDetailsResponse) now also returns `specialistName` and `teacherName` (null until assigned). The parent's child header shows «الأخصائي: …» and «المعلم: …». Needs a backend republish.

## 24. Initial assessment: the child's answers per test / game (2026-12-11) — DONE in backend source

- `InitialAssessmentGameResult.AnswersJson` (nvarchar(max), null) — migration `AddInitialAssessmentGameAnswers` (created, NOT applied).
- `POST initial-assessment/{id}/games/{slug}/result` accepts optional `answers: [{ prompt, childAnswer, correctAnswer, isCorrect }]` (≤ 200 rows, ≤ 500 chars each).
- The result's `games[]` return `answers` (empty for results saved before).
- Frontend: a ready test sends each question with the child's choice, the correct answer and the verdict; a learning game sends its end figures (label → value).

## 25. Platform game templates in the plan (done in backend code 2026-12-11, needs publish)

`POST TrainingPlan/specialist/children/{childId}/activities` also accepts `{ gameSlug, gameTitle, gameDescription, categoryName }` without `activityId`: the server uses the game activity with that slug (unique), or creates it (category by name, created if missing; `CreatedById` = specialist), then adds it to the plan. Deleted or non-game slugs → 400. `available-activities` now returns `slug`. No migration.

## 26. Plan games: slug in plan responses + saved once (done in backend code 2026-12-11, needs publish)

- `slug` in the specialist plan, the child list (with `description`, `categoryName`) and the activity detail — without it every plan game opened the default game.
- `POST TrainingPlan/children/{childId}/activities/{planActivityId}/complete-game` (Parent who owns the child) `{ score?, correctCount?, totalCount?, durationSeconds? }` marks a plan game completed once (second call → 409). Nothing in the plan is replayed (client revision 2026-12-11). No migration.

## 27. Specialist → teacher yes/no questions (client revision 2026-12-11) — DONE in backend, needs publish + migration

Question cards: the specialist adds, edits and deletes yes/no questions about a child for the
child's teacher (e.g. «هل يميّز الطفل بين حرف ك وحرف ق؟»); the teacher picks «نعم» / «لا» (two
circles) with an optional note, and may change it.

- Table `ChildTeacherQuestions` (migration `20261211200818_AddChildTeacherQuestions`, **not applied**:
  the owner runs `Update-Database` / `dotnet ef database update`).
- `GET ChildQuestions/children/{childId}` — the child's specialist or teacher.
- `POST ChildQuestions/children/{childId}` `{ text }` (1–300 chars) — the child's specialist; 409
  when the child has no teacher yet.
- `PUT ChildQuestions/{questionId}` `{ text }` — the specialist who asked; a changed text clears the
  answer (the teacher answers again).
- `PUT ChildQuestions/{questionId}/answer` `{ answer: bool, note?: string (≤500) }` — the child's teacher.
- `DELETE ChildQuestions/{questionId}` — the specialist who asked.
- Response: `{ id, childId, specialistId, specialistName, text, answer (null = not answered),
teacherNote, answeredByName, answeredAt, createdAt }`.

Frontend: tab «أسئلة للمعلم» (specialist child file) and «أسئلة الأخصائي» (teacher child file),
`features/feedback/components/ChildQuestionsSection.tsx`; MSW mirror in `mocks/handlers/childQuestions.ts`.

## 28. Plan games: rounds, play time and attempts (implemented 2026-12-11, not applied)

- `POST TrainingPlan/children/{childId}/activities/{planActivityId}/complete-game` also takes
  `answers: [{ prompt, childAnswer, correctAnswer, isCorrect, attempts }]` (max 200 rows, 500 chars
  per text) and stores `DurationSeconds` and `GameAnswersJson` on `TrainingPlanActivities`.
- `GET …/{planActivityId}/result` returns `durationSeconds` and `gameAnswers`; the
  `CorrectAnswers`/`WrongAnswers` casts no longer fail for games saved without counts.
- Migration `20261211214201_AddPlanGameAnswers` (two nullable columns). **Not applied** — the owner
  runs `Update-Database`.
- Frontend: games report rounds through `components/games/shared/roundLog.ts`. «الحرف الناقص»,
  «استمع وطابق» and the five arcade games send each round; other games send their end figures.
  The result box (eye in the plan table) shows play time, each round and its attempts.
