// Platform settings (see QUIZ_API_CONTRACT.md §1)
// Leave API_BASE_URL empty to run in mock mode (fake API, test payment redirect).
// Local dev → local platform; everywhere else → production. Use "" for mock mode.
const API_BASE_URL = ["localhost", "127.0.0.1"].includes(location.hostname) ? "http://localhost:3000" : "https://app.iqbrisk.com";
const QUIZ_VERSION = "v1";
