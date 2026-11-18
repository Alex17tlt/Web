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

  const siteTokens = [
    ["[Brand Name]", "brandName"],
    ["[Legal Company Name]", "legalCompanyName"],
    ["[Company Address]", "companyAddress"],
    ["[Company Registration Number]", "companyRegistrationNumber"],
    ["[support-email]", "supportEmail"],
    ["[billing-email]", "billingEmail"]
  ];

  function applySiteConfig(config) {
    const pairs = siteTokens
      .map(([token, key]) => [token, config[key]])
      .filter(([, value]) => typeof value === "string" && value.trim() !== "");

    function replaceTokens(value) {
      return pairs.reduce((text, [token, replacement]) => text.split(token).join(replacement), value);
    }

    document.title = replaceTokens(document.title);

    document.querySelectorAll("meta[content]").forEach((meta) => {
      const content = meta.getAttribute("content");
      if (content && content.includes("[")) meta.setAttribute("content", replaceTokens(content));
    });

    const textNodes = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest("script, style")) return NodeFilter.FILTER_REJECT;
        return node.nodeValue && node.nodeValue.includes("[")
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach((node) => {
      node.nodeValue = replaceTokens(node.nodeValue);
    });

    document.body.querySelectorAll("*").forEach((element) => {
      Array.from(element.attributes).forEach((attr) => {
        if (attr.value.includes("[")) attr.value = replaceTokens(attr.value);
      });
    });
  }

  fetch("/site.json", { cache: "no-cache" })
    .then((response) => {
      if (!response.ok) throw new Error("site.json missing");
      return response.json();
    })
    .then(applySiteConfig)
    .catch(() => {});
})();
