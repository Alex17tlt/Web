(function () {
  const root = document.documentElement;
  const storedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
    document.querySelectorAll(".theme-toggle").forEach((button) => {
      button.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
      button.textContent = theme === "dark" ? "☀" : "☾";
    });
  }

  setTheme(storedTheme || (prefersDark ? "dark" : "light"));

  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const current = root.getAttribute("data-theme") || "light";
      setTheme(current === "dark" ? "light" : "dark");
    });
  });

  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#site-nav");

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const banner = document.querySelector(".cookie-banner");
  const accept = document.querySelector("[data-cookie-accept]");
  const dismiss = document.querySelector("[data-cookie-dismiss]");

  if (banner && localStorage.getItem("cookieNoticeAcknowledged") !== "yes") {
    banner.classList.add("is-visible");
  }

  function closeCookieBanner() {
    localStorage.setItem("cookieNoticeAcknowledged", "yes");
    if (banner) banner.classList.remove("is-visible");
  }

  if (accept) accept.addEventListener("click", closeCookieBanner);
  if (dismiss) dismiss.addEventListener("click", closeCookieBanner);
})();
