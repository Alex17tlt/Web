import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const i18nDir = path.join(root, "public", "test", "i18n");

const LOGIN_LABELS = {
  en: "Log in",
  es: "Iniciar sesión",
  pt: "Iniciar sessão",
  fr: "Connexion",
  de: "Anmelden",
  pl: "Zaloguj się",
  tr: "Giriş yap",
  hu: "Bejelentkezés",
  ro: "Conectare",
  da: "Log ind",
  no: "Logg inn",
  sv: "Logga in",
  hr: "Prijavi se",
  it: "Accedi",
  bg: "Вход",
  el: "Σύνδεση",
  lv: "Pieteikties",
  lt: "Prisijungti",
  sk: "Prihlásiť sa",
  fi: "Kirjaudu sisään",
  cs: "Přihlásit se",
  et: "Logi sisse",
  ja: "ログイン",
};

for (const [lang, label] of Object.entries(LOGIN_LABELS)) {
  const file = path.join(i18nDir, `${lang}.json`);
  if (!fs.existsSync(file)) {
    console.error(`File not found: ${file}`);
    continue;
  }
  const content = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!content.chrome) content.chrome = {};
  content.chrome.login = label;
  fs.writeFileSync(file, JSON.stringify(content, null, 2) + "\n", "utf8");
  console.log(`Updated ${lang}.json with chrome.login = "${label}"`);
}
