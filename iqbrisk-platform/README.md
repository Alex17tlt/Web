# IQBrisk quiz: static build

Built to follow QUIZ_API_CONTRACT.md.

## Folders
- `iqbrisk-quiz/` is the production version (English). Upload the contents of this folder to the subpath, e.g. `https://iqbrisk.com/test/`.
  - `index.html` is the entry point. All paths are relative.
  - `config.js` holds `API_BASE_URL` and `QUIZ_VERSION`. These are the only settings.
  - `questions.json` holds the questions with ids `q01`…`q34`, option ids `a`/`b`/`c`… and a `domain` for each. It contains no correct answers.
- `ru-preview/` is the Russian version, for review only. It uses the same ids and the same answer key.
- `answer-key.json` is **for the platform only**. The quiz does not load it, so do not upload it with the quiz.

## Modes
- **Mock mode:**
  - When it is on: `API_BASE_URL` is empty, or the URL has `?mock=1`.
  - What it does: the API is faked, and `/api/checkout` returns `index.html?checkout=success`.
  - What you see: a "Test mode" banner and the "Screens" jump menu.
- **Live mode:**
  - How to turn it on: set `API_BASE_URL = "https://app.iqbrisk.com"` in `config.js`.
  - You can add `?dev=1` to show the jump menu.

## Flow
1. **Questions:** time is tracked per question in ms. Answers are kept in localStorage (`iqb`).
2. **Submit answers:**
   - On the analysing screen the quiz sends `POST /api/quiz/complete` with `quizVersion`, `startedAt`, `finishedAt`, `answers[{questionId, answerId, timeMs}]` and `utm` (from `utm_source`, `utm_medium` and `utm_campaign`, when present).
   - The returned `attemptId` is saved to `iqb_attempt_id`, and only then are the answers cleared.
   - On an error the quiz shows a message and a "Try again" button, and the answers are kept.
3. **Teaser:** the "Your result is ready" screen. No score is calculated or shown.
4. **Paywall:**
   - The checkout popup has an email field (validated) and a required consent checkbox with links to `/terms-of-use`, `/privacy-policy` and `/refund-policy`.
   - On submit the quiz sends `POST /api/checkout {attemptId, email, consent:true}` and then redirects to `checkoutUrl`.
5. **Cancelled payment:** `?checkout=cancelled` reopens the paywall popup with the saved attempt. The quiz is not restarted.

The quiz never calls a payment provider and never calculates the IQ.
