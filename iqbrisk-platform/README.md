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

## Meta Ads reporting

The password-protected `/funnel?section=revenue` page uses Meta for ad spend and the server database for confirmed paid trials, paid reports, and report revenue. **Blended trial CPA** is Meta spend divided by paid trials; **blended report ROAS** is report revenue divided by Meta spend, using the app’s configured USD/EUR/JPY rates where needed. Payments can come from any traffic source, not just Meta. Totals follow the date picker using the ad account’s time zone and count payments by fulfillment date, not when the customer saw an ad. If Meta is unavailable, the panel shows payments on the app’s UTC+3 calendar without ad ratios.

Payment counts use fulfilled, positive Stripe charges matched to the purchase’s recorded funnel flow. Legacy or unknown flows, free/fake checkouts, and renewals are excluded. Report sales exclude recorded full refunds and disputes, not partial refunds or fees. Paid trial counts are gross of refunds. These figures do not replace the app’s existing Revenue report.

1. Put a fresh access token with `ads_read` and access to the selected ad account in `.env.local` for development or `/etc/iqbrisk/iqbrisk.env` in production. Use `META_ACCESS_TOKEN_ZHENYA` for `/test` and `META_ACCESS_TOKEN_QUIZ` for `/quiz`. Do not store tokens in example files or commit them.
2. Set the corresponding ad account ID (or comma-separated list of IDs if including historical/banned accounts) and verify which campaigns send to that URL. Set `META_AD_CAMPAIGN_IDS_TEST` or `META_AD_CAMPAIGN_IDS_QUIZ` to comma-separated IDs. Only use `META_AD_ACCOUNT_DEDICATED_TEST=true` or `META_AD_ACCOUNT_DEDICATED_QUIZ=true` **instead** if the entire account belongs to that one funnel. See `deploy/iqbrisk.env.example` for the account ID keys. The scopes must not overlap. `/quiz` can stay unconfigured while `/test` is live.
3. Restart the app after changing the server environment. Compare one finished week’s spend to Meta Ads Manager with the same campaigns and calendar dates, and reconcile paid trials and reports against the database using the same flow and fulfillment dates. The panel uses the last 30 days when the app selector is set to All time; custom ranges of up to 90 days are supported.
