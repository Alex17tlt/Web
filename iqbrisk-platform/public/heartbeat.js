// Counts active time on the member area. Loaded by the platform layout and injected into the
// standalone test/course pages. The server decides how much time each ping is worth.
(function () {
  if (window.__iqbHeartbeat) return;
  window.__iqbHeartbeat = true;

  var PING_MS = 60000; // one ping a minute
  var ACTIVE_WINDOW_MS = 90000; // input within this window counts as "using it"
  var lastInput = Date.now();
  var lastMark = 0;

  function mark() {
    var now = Date.now();
    if (now - lastMark < 1000) return; // throttle noisy events (mousemove, scroll)
    lastMark = now;
    lastInput = now;
  }

  ["pointerdown", "pointermove", "keydown", "scroll", "touchstart", "wheel"].forEach(function (name) {
    window.addEventListener(name, mark, { passive: true, capture: true });
  });

  function ping() {
    if (document.visibilityState !== "visible") return;
    if (Date.now() - lastInput > ACTIVE_WINDOW_MS) return;
    try {
      fetch("/api/heartbeat", { method: "POST", keepalive: true, credentials: "same-origin" }).catch(function () {});
    } catch (e) {
      // network or fetch unavailable: nothing depends on it
    }
  }

  setInterval(ping, PING_MS);
  ping(); // first ping opens today's row; time is credited from the next one
})();
