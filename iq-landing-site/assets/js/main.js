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

  const europe = new Set([
    "AD", "AL", "AT", "AX", "BA", "BE", "BG", "BY", "CH", "CY", "CZ", "DE", "DK", "EE", "ES", "FI",
    "FO", "FR", "GB", "GG", "GI", "GR", "HR", "HU", "IE", "IM", "IS", "IT", "JE", "LI", "LT", "LU",
    "LV", "MC", "MD", "ME", "MK", "MT", "NL", "NO", "PL", "PT", "RO", "RS", "RU", "SE", "SI", "SK",
    "SM", "UA", "VA", "XK"
  ]);
  const prices = {
    usd: { trial: "$0.99", monthly: "$39.99" },
    eur: { trial: "€0.99", monthly: "€39.99" }
  };

  function applyCurrency(currency) {
    const amounts = prices[currency];
    document.querySelectorAll("[data-price]").forEach((el) => {
      const amount = amounts[el.getAttribute("data-price")];
      if (amount) el.textContent = amount;
    });
  }

  const priceNodes = document.querySelectorAll("[data-price]");
  if (priceNodes.length) {
    fetch("https://get.geojs.io/v1/ip/country.json")
      .then((response) => {
        if (!response.ok) throw new Error("country lookup failed");
        return response.json();
      })
      .then((data) => {
        const code = String(data.country || "").toUpperCase();
        if (europe.has(code)) applyCurrency("eur");
      })
      .catch(() => {});
  }
})();
