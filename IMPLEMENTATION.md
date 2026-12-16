# Staged implementation
Use existing frontend folder. Backend remains untouched. Start with stage 01 only. All stages use mock repositories with stable IDs and documented data contracts; no fake backend claims. Build complete feature slices, not individual component tasks. Each stage has two PNG references in references/. The reference layouts are draft design decisions, not final user approval.

## 1. Foundation
References: `01-foundation-light.png`, `01-foundation-dark.png`.
Implement tokens, typography, theme persistence, navigation and accessible primitives. Three tabs, avatar profile, pager motion with reduced motion. Verify theme changes and swipe behavior.

## 2. Onboarding
References: `02-onboarding-light.png`, `02-onboarding-dark.png`.
Welcome, age/height/weight (optional where appropriate), primary goal, optional secondary goal, ability assessment (push-ups/squats/plank and history, skip and conservative default), equipment multi-select, days and 15/30/45/60 min, limitations/preferences, plan preview. Account creation later. No mandatory maximal tests or invented validated scores.

## 3. Home
References: `03-home-light.png`, `03-home-dark.png`.
Today workout, start, compact weekly consistency, next session, contextual rule-based insight, profile avatar. New user, rest day, completed, active, offline and error states. Avoid duplicated statistics.

## 4. Workouts
References: `04-workouts-light.png`, `04-workouts-dark.png`.
Plan and exercise library, search and filters, workout preview, pre-session substitutions and editable targets. Bodyweight/dumbbells/pull-up bar only, mobility included. Use fixtures; catalogue and license verification pending. Do not ship placeholder poses as instruction.

## 5. Active workout
References: `05-active-light.png`, `05-active-dark.png`.
Static start/end demonstrations, set progress, one-tap complete defaults to prescribed reps with optional correction, timed countdown, adjustable rest, pause/resume/exit and autosave. No mid-session swaps; allow skip. Completion summary and too easy/just right/too difficult feedback, separate discomfort flag. No camera rep detection. Stop exercise on pain; no automatic progression until validated.

## 6. Progress
References: `06-progress-light.png`, `06-progress-dark.png`.
Overview, strength progression per exercise (reps/load/time), real PRs, muscle coverage from logged training, calendar and history detail. No weight, measurements, photos, fake calories or fitness scores. Clearly distinguish empty and fixture states.

## 7. Profile
References: `07-profile-light.png`, `07-profile-dark.png`.
Appearance, equipment, schedule, goals, accessibility, account placeholders until backend integration. Persist local preferences and explain when changes affect future plans. No Coach tab or LLM.

## Approval gate (every stage)
Run lint/tests if configured, Android/iOS JS exports where feasible; report actual results and native testing limits. Provide changed files, screenshots if available, device test instructions and ask for rating. STOP until explicit approval. Do not implement future stages. After all seven stages, separately plan backend integration and evidence-based training rules. No automatic programme changes based on one workout.
