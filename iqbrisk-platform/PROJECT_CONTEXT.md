# IQBrisk project context

IQBrisk is a membership platform in this folder (`iqbrisk-platform`). The git repo root is the parent `Web` folder, which only holds git metadata and IDE files.

Stack: Next.js 16 (App Router), React 19, next-intl, SQLite through Drizzle and better-sqlite3, magic-link sessions (jose), Zod. Payments use a fake provider in development.

Locales (23): en, es, pt, fr, de, pl, tr, hu, ro, da, no, sv, hr, it, bg, el, lv, lt, sk, fi, cs, et, ja. Language priority everywhere (quiz and app): `?lang=xx` in the URL (strict override; `src/proxy.ts` writes it into the `NEXT_LOCALE` cookie) > `NEXT_LOCALE` cookie > browser language (`Accept-Language`) > `en`. Ad links can force a language with e.g. `?lang=pl`; unsupported codes are ignored. Shared copy lives in `messages/<locale>.json`. Account copy is in `messages/account/`, cancellation copy in `messages/cancel/`. `src/i18n/messages.ts` loads and merges those files.

Members sign in with an emailed link, not by typing an email alone. A session lasts 30 days. The account page edits avatar, username, and language. Cancellation is reason, feedback, an optional counter-offer (only when `CANCEL_OFFER_PERCENT` is set), then confirm. Access continues until the end of the current period. The German confirm button is "Jetzt kündigen".

Run the app with `npm run dev` from this folder. Apply schema changes with `npm run db:push`.

## Project tree

```text
.env.local  (names only, values redacted)
AGENTS.md
content/answer-key.json
drizzle.config.ts
eslint.config.mjs
messages/account/de.json
messages/account/en.json
messages/account/es.json
messages/account/fr.json
messages/account/it.json
messages/cancel/de.json
messages/cancel/en.json
messages/cancel/es.json
messages/cancel/fr.json
messages/cancel/it.json
messages/de.json
messages/en.json
messages/es.json
messages/fr.json
messages/it.json
next-env.d.ts
next.config.ts
package-lock.json  (omitted: generated lockfile)
package.json
postcss.config.mjs
public/dev-quiz.html
README.md
scripts/export-snapshot.mjs
src/app/(platform)/account/actions.ts
src/app/(platform)/account/cancel/actions.ts
src/app/(platform)/account/cancel/CancelFlow.tsx
src/app/(platform)/account/cancel/done/page.tsx
src/app/(platform)/account/cancel/page.tsx
src/app/(platform)/account/page.tsx
src/app/(platform)/dashboard/actions.ts
src/app/(platform)/dashboard/page.tsx
src/app/(platform)/layout.tsx
src/app/api/auth/enter/route.ts
src/app/api/auth/handoff/route.ts
src/app/api/auth/logout/route.ts
src/app/api/checkout/route.ts
src/app/api/payments/fake/pay/route.ts
src/app/api/quiz/complete/route.ts
src/app/fake-checkout/page.tsx
src/app/globals.css
src/app/inactive/page.tsx
src/app/layout.tsx
src/app/login/actions.ts
src/app/login/page.tsx
src/app/page.tsx
src/components/Avatar.tsx
src/components/DomainBars.tsx
src/components/Logo.tsx
src/components/NavLinks.tsx
src/components/ResultModal.tsx
src/components/ScoreRing.tsx
src/db/index.ts
src/db/queries.ts
src/db/schema.ts
src/i18n/locales.ts
src/i18n/messages.ts
src/i18n/request.ts
src/lib/auth/session.ts
src/lib/auth/tokens.ts
src/lib/avatars.ts
src/lib/cancel.ts
src/lib/config.ts
src/lib/cors.ts
src/lib/email.ts
src/lib/format.ts
src/lib/fulfillment.ts
src/lib/payments/fake.ts
src/lib/payments/index.ts
src/lib/queries.ts
src/lib/retention.ts
src/lib/scoring.ts
src/lib/types.ts
tsconfig.json
```

## Files

### .env.local

Values are redacted. Only the variable names are listed.

```text
APP_URL=[redacted]
QUIZ_URL=[redacted]
QUIZ_ORIGINS=[redacted]
AUTH_SECRET=[redacted]
DATABASE_PATH=[redacted]
PAYMENT_PROVIDER=[redacted]
TRIAL_DAYS=[redacted]
SUPPORT_EMAIL=[redacted]
EMAIL_FROM=[redacted]
RESEND_API_KEY=[redacted]
```

### AGENTS.md

````markdown
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
````

### content/answer-key.json

````json
{
  "q01": { "correct": "b", "domain": "reasoning" },
  "q02": { "correct": "d", "domain": "reasoning" },
  "q03": { "correct": "a", "domain": "memory" },
  "q04": { "correct": "c", "domain": "memory" },
  "q05": { "correct": "b", "domain": "attention" },
  "q06": { "correct": "a", "domain": "attention" },
  "q07": { "correct": "d", "domain": "speed" },
  "q08": { "correct": "c", "domain": "speed" },
  "q09": { "correct": "a", "domain": "flexibility" },
  "q10": { "correct": "b", "domain": "flexibility" }
}
````

### drizzle.config.ts

````ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  dbCredentials: { url: process.env.DATABASE_PATH ?? "./data/app.db" },
});
````

### eslint.config.mjs

````js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
````

### messages/account/de.json

````json
{
  "account": {
    "title": "Konto",
    "subtitle": "Verwalte dein Profil, deine Sprache und deine Mitgliedschaft.",
    "saved": "Änderungen gespeichert.",
    "errorUsername": "Der Benutzername muss 2–24 Zeichen lang sein: Buchstaben, Zahlen, Leerzeichen, Punkte, Binde- oder Unterstriche.",
    "profile": {
      "title": "Profil",
      "avatar": "Wähle dein Symbol",
      "username": "Benutzername",
      "save": "Profil speichern"
    },
    "email": {
      "title": "E-Mail-Adresse",
      "hint": "Diese E-Mail-Adresse hast du beim Bezahlen verwendet. Wende dich an den Support, um sie zu ändern."
    },
    "language": { "title": "Sprache", "save": "Speichern" },
    "membership": {
      "title": "Mitgliedschaft",
      "plan": "IQBrisk-Mitgliedschaft",
      "price": "{price} / Monat",
      "status": {
        "trialing": "Testphase",
        "active": "Aktiv",
        "canceling": "Gekündigt",
        "canceled": "Beendet",
        "past_due": "Zahlungsproblem"
      },
      "trialEnds": "Deine Testphase endet am {date}. Danach verlängert sich deine Mitgliedschaft zum Preis von {price} pro Monat.",
      "renews": "Nächste Verlängerung am {date}.",
      "accessUntil": "Du hast Zugang bis zum {date}. Es erfolgen keine weiteren Abbuchungen."
    },
    "support": {
      "title": "Support",
      "body": "Fragen zu deinem Ergebnis, zur Abrechnung oder zum Zugang? Wir helfen dir gern.",
      "cta": "Support kontaktieren"
    },
    "danger": {
      "title": "Abonnement kündigen",
      "body": "Du kannst jederzeit kündigen. Dein Zugang bleibt bis zum Ende des aktuellen Abrechnungszeitraums bestehen.",
      "cta": "Verträge hier kündigen",
      "alreadyCanceled": "Dein Abonnement ist bereits gekündigt."
    }
  }
}
````

### messages/account/en.json

````json
{
  "account": {
    "title": "Account",
    "subtitle": "Manage your profile, language and membership.",
    "saved": "Changes saved.",
    "errorUsername": "Username must be 2–24 characters: letters, numbers, spaces, dots, dashes or underscores.",
    "profile": {
      "title": "Profile",
      "avatar": "Choose your icon",
      "username": "Username",
      "save": "Save profile"
    },
    "email": {
      "title": "Email address",
      "hint": "This is the email you used at checkout. To change it, contact support."
    },
    "language": { "title": "Language", "save": "Save" },
    "membership": {
      "title": "Membership",
      "plan": "IQBrisk membership",
      "price": "{price} / month",
      "status": {
        "trialing": "Trial",
        "active": "Active",
        "canceling": "Canceled",
        "canceled": "Ended",
        "past_due": "Payment issue"
      },
      "trialEnds": "Your trial ends on {date}. After that, your membership renews at {price} per month.",
      "renews": "Next renewal on {date}.",
      "accessUntil": "You have access until {date}. You won't be charged again."
    },
    "support": {
      "title": "Support",
      "body": "Questions about your result, billing or access? We're happy to help.",
      "cta": "Email support"
    },
    "danger": {
      "title": "Cancel subscription",
      "body": "You can cancel anytime. You'll keep access until the end of your current billing period.",
      "cta": "Cancel subscription",
      "alreadyCanceled": "Your subscription is already canceled."
    }
  }
}
````

### messages/account/es.json

````json
{
  "account": {
    "title": "Cuenta",
    "subtitle": "Gestiona tu perfil, tu idioma y tu suscripción.",
    "saved": "Cambios guardados.",
    "errorUsername": "El nombre de usuario debe tener entre 2 y 24 caracteres: letras, números, espacios, puntos, guiones o guiones bajos.",
    "profile": {
      "title": "Perfil",
      "avatar": "Elige tu icono",
      "username": "Nombre de usuario",
      "save": "Guardar perfil"
    },
    "email": {
      "title": "Correo electrónico",
      "hint": "Es el correo que usaste al pagar. Para cambiarlo, contacta con soporte."
    },
    "language": { "title": "Idioma", "save": "Guardar" },
    "membership": {
      "title": "Suscripción",
      "plan": "Suscripción IQBrisk",
      "price": "{price} / mes",
      "status": {
        "trialing": "Prueba",
        "active": "Activa",
        "canceling": "Cancelada",
        "canceled": "Finalizada",
        "past_due": "Problema con el pago"
      },
      "trialEnds": "Tu prueba termina el {date}. Después, tu suscripción se renovará por {price} al mes.",
      "renews": "Próxima renovación: {date}.",
      "accessUntil": "Tienes acceso hasta el {date}. No se te volverá a cobrar."
    },
    "support": {
      "title": "Soporte",
      "body": "¿Tienes dudas sobre tu resultado, la facturación o el acceso? Estamos aquí para ayudarte.",
      "cta": "Escribir a soporte"
    },
    "danger": {
      "title": "Cancelar suscripción",
      "body": "Puedes cancelar cuando quieras. Mantendrás el acceso hasta el final del periodo de facturación actual.",
      "cta": "Cancelar suscripción",
      "alreadyCanceled": "Tu suscripción ya está cancelada."
    }
  }
}
````

### messages/account/fr.json

````json
{
  "account": {
    "title": "Compte",
    "subtitle": "Gérez votre profil, votre langue et votre abonnement.",
    "saved": "Modifications enregistrées.",
    "errorUsername": "Le nom d'utilisateur doit comporter de 2 à 24 caractères : lettres, chiffres, espaces, points, tirets ou traits de soulignement.",
    "profile": {
      "title": "Profil",
      "avatar": "Choisissez votre icône",
      "username": "Nom d'utilisateur",
      "save": "Enregistrer le profil"
    },
    "email": {
      "title": "Adresse e-mail",
      "hint": "Il s'agit de l'adresse utilisée lors du paiement. Pour la modifier, contactez l'assistance."
    },
    "language": { "title": "Langue", "save": "Enregistrer" },
    "membership": {
      "title": "Abonnement",
      "plan": "Abonnement IQBrisk",
      "price": "{price} / mois",
      "status": {
        "trialing": "Essai",
        "active": "Actif",
        "canceling": "Résilié",
        "canceled": "Terminé",
        "past_due": "Problème de paiement"
      },
      "trialEnds": "Votre essai se termine le {date}. Ensuite, votre abonnement sera renouvelé au prix de {price} par mois.",
      "renews": "Prochain renouvellement le {date}.",
      "accessUntil": "Vous avez accès jusqu'au {date}. Vous ne serez plus débité."
    },
    "support": {
      "title": "Assistance",
      "body": "Une question sur votre résultat, la facturation ou l'accès ? Nous sommes là pour vous aider.",
      "cta": "Contacter l'assistance"
    },
    "danger": {
      "title": "Résilier l'abonnement",
      "body": "Vous pouvez résilier à tout moment. Vous conservez l'accès jusqu'à la fin de la période de facturation en cours.",
      "cta": "Résilier l'abonnement",
      "alreadyCanceled": "Votre abonnement est déjà résilié."
    }
  }
}
````

### messages/account/it.json

````json
{
  "account": {
    "title": "Account",
    "subtitle": "Gestisci il tuo profilo, la lingua e l'abbonamento.",
    "saved": "Modifiche salvate.",
    "errorUsername": "Il nome utente deve avere da 2 a 24 caratteri: lettere, numeri, spazi, punti, trattini o trattini bassi.",
    "profile": {
      "title": "Profilo",
      "avatar": "Scegli la tua icona",
      "username": "Nome utente",
      "save": "Salva profilo"
    },
    "email": {
      "title": "Indirizzo email",
      "hint": "È l'email che hai usato al momento del pagamento. Per modificarla, contatta l'assistenza."
    },
    "language": { "title": "Lingua", "save": "Salva" },
    "membership": {
      "title": "Abbonamento",
      "plan": "Abbonamento IQBrisk",
      "price": "{price} / mese",
      "status": {
        "trialing": "Prova",
        "active": "Attivo",
        "canceling": "Disdetto",
        "canceled": "Terminato",
        "past_due": "Problema di pagamento"
      },
      "trialEnds": "La tua prova termina il {date}. Dopo, l'abbonamento si rinnoverà a {price} al mese.",
      "renews": "Prossimo rinnovo: {date}.",
      "accessUntil": "Hai accesso fino al {date}. Non riceverai altri addebiti."
    },
    "support": {
      "title": "Assistenza",
      "body": "Domande sul risultato, sulla fatturazione o sull'accesso? Siamo qui per aiutarti.",
      "cta": "Scrivi all'assistenza"
    },
    "danger": {
      "title": "Disdici abbonamento",
      "body": "Puoi disdire in qualsiasi momento. Manterrai l'accesso fino alla fine del periodo di fatturazione in corso.",
      "cta": "Disdici abbonamento",
      "alreadyCanceled": "Il tuo abbonamento è già disdetto."
    }
  }
}
````

### messages/cancel/de.json

````json
{
  "cancel": {
    "title": "Abonnement kündigen",
    "stepOf": "Schritt {current} von {total}",
    "continue": "Weiter",
    "back": "Zurück",
    "skip": "Direkt zur Kündigung",
    "keep": "Mitgliedschaft behalten",
    "reason": {
      "title": "Warum möchtest du kündigen?",
      "subtitle": "Optional. Deine Antwort hilft uns, besser zu werden.",
      "options": {
        "too_expensive": "Es ist mir zu teuer",
        "only_result": "Ich wollte nur mein Testergebnis",
        "not_useful": "Die Inhalte sind für mich nicht hilfreich",
        "no_time": "Ich habe keine Zeit, es zu nutzen",
        "technical": "Ich hatte technische Probleme",
        "other": "Ein anderer Grund"
      }
    },
    "feedback": {
      "title": "Was können wir besser machen?",
      "subtitle": "Optional. Was hätte IQBrisk für dich lohnenswert gemacht?",
      "placeholder": "Deine Vorschläge…"
    },
    "offer": {
      "title": "Bevor du gehst",
      "body": "Bleib bei IQBrisk und erhalte {percent} % Rabatt für {months, plural, one {den nächsten Monat} other {die nächsten # Monate}}.",
      "accept": "Angebot annehmen",
      "decline": "Nein danke, weiter",
      "accepted": "Angebot aktiviert",
      "acceptedBody": "Schön, dass du bleibst! Der Rabatt gilt für deine nächsten Zahlungen."
    },
    "confirm": {
      "title": "Kündigung bestätigen",
      "body": "Dein Abonnement verlängert sich nicht mehr und es erfolgen keine weiteren Abbuchungen. Du hast vollen Zugang bis zum {date}.",
      "button": "Jetzt kündigen",
      "working": "Wird gekündigt…"
    },
    "error": "Etwas ist schiefgelaufen. Bitte versuche es erneut oder schreib uns an {email}.",
    "done": {
      "title": "Dein Abonnement ist gekündigt",
      "body": "Es erfolgen keine weiteren Abbuchungen. Du hast vollen Zugang bis zum {date}.",
      "emailSent": "Eine Bestätigung wurde an {email} gesendet.",
      "cta": "Zurück zur Übersicht"
    },
    "email": {
      "subject": "Kündigungsbestätigung für dein IQBrisk-Abonnement",
      "intro": "Hiermit bestätigen wir die Kündigung deines IQBrisk-Abonnements.",
      "access": "Es erfolgen keine weiteren Abbuchungen. Du hast vollen Zugang zur Plattform bis zum {date}.",
      "date": "Kündigung eingegangen am",
      "reference": "Kündigungsnummer",
      "changedMind": "Du hast es dir anders überlegt? Schreib uns an {email} und wir stellen deine Mitgliedschaft wieder her."
    }
  }
}
````

### messages/cancel/en.json

````json
{
  "cancel": {
    "title": "Cancel subscription",
    "stepOf": "Step {current} of {total}",
    "continue": "Continue",
    "back": "Back",
    "skip": "Skip to cancellation",
    "keep": "Keep my membership",
    "reason": {
      "title": "Why do you want to cancel?",
      "subtitle": "Optional. Your answer helps us improve.",
      "options": {
        "too_expensive": "It's too expensive",
        "only_result": "I only wanted my test result",
        "not_useful": "The content isn't useful to me",
        "no_time": "I don't have time to use it",
        "technical": "I had technical problems",
        "other": "Another reason"
      }
    },
    "feedback": {
      "title": "What could we do better?",
      "subtitle": "Optional. Tell us what would have made IQBrisk worth keeping.",
      "placeholder": "Your suggestions…"
    },
    "offer": {
      "title": "Before you go",
      "body": "Stay with IQBrisk and get {percent}% off for the next {months, plural, one {month} other {# months}}.",
      "accept": "Accept offer",
      "decline": "No thanks, continue",
      "accepted": "Offer applied",
      "acceptedBody": "Thanks for staying with us! Your discount will apply to your next payments."
    },
    "confirm": {
      "title": "Confirm cancellation",
      "body": "Your subscription won't renew and you won't be charged again. You keep full access until {date}.",
      "button": "Cancel now",
      "working": "Canceling…"
    },
    "error": "Something went wrong. Please try again or contact us at {email}.",
    "done": {
      "title": "Your subscription is canceled",
      "body": "You won't be charged again. You keep full access until {date}.",
      "emailSent": "A confirmation has been sent to {email}.",
      "cta": "Back to dashboard"
    },
    "email": {
      "subject": "Your IQBrisk subscription has been canceled",
      "intro": "This email confirms that your IQBrisk subscription has been canceled.",
      "access": "You won't be charged again. You keep full access to the platform until {date}.",
      "date": "Canceled on",
      "reference": "Cancellation reference",
      "changedMind": "Changed your mind? Write to us at {email} and we'll restore your membership."
    }
  }
}
````

### messages/cancel/es.json

````json
{
  "cancel": {
    "title": "Cancelar suscripción",
    "stepOf": "Paso {current} de {total}",
    "continue": "Continuar",
    "back": "Atrás",
    "skip": "Ir a la cancelación",
    "keep": "Mantener mi suscripción",
    "reason": {
      "title": "¿Por qué quieres cancelar?",
      "subtitle": "Opcional. Tu respuesta nos ayuda a mejorar.",
      "options": {
        "too_expensive": "Es demasiado caro",
        "only_result": "Solo quería mi resultado",
        "not_useful": "El contenido no me resulta útil",
        "no_time": "No tengo tiempo para usarlo",
        "technical": "Tuve problemas técnicos",
        "other": "Otro motivo"
      }
    },
    "feedback": {
      "title": "¿Qué podríamos mejorar?",
      "subtitle": "Opcional. Cuéntanos qué habría hecho que IQBrisk valiera la pena.",
      "placeholder": "Tus sugerencias…"
    },
    "offer": {
      "title": "Antes de irte",
      "body": "Quédate en IQBrisk y obtén un {percent} % de descuento {months, plural, one {el próximo mes} other {durante los próximos # meses}}.",
      "accept": "Aceptar oferta",
      "decline": "No, gracias, continuar",
      "accepted": "Oferta aplicada",
      "acceptedBody": "¡Gracias por quedarte! El descuento se aplicará a tus próximos pagos."
    },
    "confirm": {
      "title": "Confirmar cancelación",
      "body": "Tu suscripción no se renovará y no se te volverá a cobrar. Mantienes el acceso completo hasta el {date}.",
      "button": "Cancelar ahora",
      "working": "Cancelando…"
    },
    "error": "Algo salió mal. Inténtalo de nuevo o escríbenos a {email}.",
    "done": {
      "title": "Tu suscripción está cancelada",
      "body": "No se te volverá a cobrar. Mantienes el acceso completo hasta el {date}.",
      "emailSent": "Hemos enviado una confirmación a {email}.",
      "cta": "Volver al panel"
    },
    "email": {
      "subject": "Confirmación de cancelación de tu suscripción a IQBrisk",
      "intro": "Te confirmamos que tu suscripción a IQBrisk ha sido cancelada.",
      "access": "No se te volverá a cobrar. Mantienes el acceso completo a la plataforma hasta el {date}.",
      "date": "Fecha de cancelación",
      "reference": "Referencia de cancelación",
      "changedMind": "¿Has cambiado de opinión? Escríbenos a {email} y restableceremos tu suscripción."
    }
  }
}
````

### messages/cancel/fr.json

````json
{
  "cancel": {
    "title": "Résilier l'abonnement",
    "stepOf": "Étape {current} sur {total}",
    "continue": "Continuer",
    "back": "Retour",
    "skip": "Passer à la résiliation",
    "keep": "Garder mon abonnement",
    "reason": {
      "title": "Pourquoi souhaitez-vous résilier ?",
      "subtitle": "Facultatif. Votre réponse nous aide à nous améliorer.",
      "options": {
        "too_expensive": "C'est trop cher",
        "only_result": "Je voulais seulement mon résultat",
        "not_useful": "Le contenu ne m'est pas utile",
        "no_time": "Je n'ai pas le temps de l'utiliser",
        "technical": "J'ai rencontré des problèmes techniques",
        "other": "Une autre raison"
      }
    },
    "feedback": {
      "title": "Que pourrions-nous améliorer ?",
      "subtitle": "Facultatif. Dites-nous ce qui vous aurait donné envie de rester.",
      "placeholder": "Vos suggestions…"
    },
    "offer": {
      "title": "Avant de partir",
      "body": "Restez sur IQBrisk et profitez de {percent} % de réduction {months, plural, one {le mois prochain} other {pendant les # prochains mois}}.",
      "accept": "Accepter l'offre",
      "decline": "Non merci, continuer",
      "accepted": "Offre appliquée",
      "acceptedBody": "Merci de rester avec nous ! La réduction s'appliquera à vos prochains paiements."
    },
    "confirm": {
      "title": "Confirmer la résiliation",
      "body": "Votre abonnement ne sera pas renouvelé et vous ne serez plus débité. Vous conservez un accès complet jusqu'au {date}.",
      "button": "Résilier maintenant",
      "working": "Résiliation en cours…"
    },
    "error": "Une erreur s'est produite. Veuillez réessayer ou nous écrire à {email}.",
    "done": {
      "title": "Votre abonnement est résilié",
      "body": "Vous ne serez plus débité. Vous conservez un accès complet jusqu'au {date}.",
      "emailSent": "Une confirmation a été envoyée à {email}.",
      "cta": "Retour au tableau de bord"
    },
    "email": {
      "subject": "Confirmation de résiliation de votre abonnement IQBrisk",
      "intro": "Nous vous confirmons la résiliation de votre abonnement IQBrisk.",
      "access": "Vous ne serez plus débité. Vous conservez un accès complet à la plateforme jusqu'au {date}.",
      "date": "Date de résiliation",
      "reference": "Référence de résiliation",
      "changedMind": "Vous avez changé d'avis ? Écrivez-nous à {email} et nous rétablirons votre abonnement."
    }
  }
}
````

### messages/cancel/it.json

````json
{
  "cancel": {
    "title": "Disdici abbonamento",
    "stepOf": "Passaggio {current} di {total}",
    "continue": "Continua",
    "back": "Indietro",
    "skip": "Vai alla disdetta",
    "keep": "Mantieni il mio abbonamento",
    "reason": {
      "title": "Perché vuoi disdire?",
      "subtitle": "Facoltativo. La tua risposta ci aiuta a migliorare.",
      "options": {
        "too_expensive": "È troppo costoso",
        "only_result": "Volevo solo il mio risultato",
        "not_useful": "I contenuti non mi sono utili",
        "no_time": "Non ho tempo per usarlo",
        "technical": "Ho avuto problemi tecnici",
        "other": "Un altro motivo"
      }
    },
    "feedback": {
      "title": "Cosa potremmo migliorare?",
      "subtitle": "Facoltativo. Dicci cosa ti avrebbe convinto a restare.",
      "placeholder": "I tuoi suggerimenti…"
    },
    "offer": {
      "title": "Prima di andare",
      "body": "Resta su IQBrisk e ottieni il {percent}% di sconto {months, plural, one {per il prossimo mese} other {per i prossimi # mesi}}.",
      "accept": "Accetta l'offerta",
      "decline": "No grazie, continua",
      "accepted": "Offerta applicata",
      "acceptedBody": "Grazie per aver scelto di restare! Lo sconto verrà applicato ai tuoi prossimi pagamenti."
    },
    "confirm": {
      "title": "Conferma la disdetta",
      "body": "Il tuo abbonamento non si rinnoverà e non riceverai altri addebiti. Mantieni l'accesso completo fino al {date}.",
      "button": "Disdici ora",
      "working": "Disdetta in corso…"
    },
    "error": "Qualcosa è andato storto. Riprova o scrivici a {email}.",
    "done": {
      "title": "Il tuo abbonamento è disdetto",
      "body": "Non riceverai altri addebiti. Mantieni l'accesso completo fino al {date}.",
      "emailSent": "Abbiamo inviato una conferma a {email}.",
      "cta": "Torna alla dashboard"
    },
    "email": {
      "subject": "Conferma della disdetta del tuo abbonamento IQBrisk",
      "intro": "Ti confermiamo che il tuo abbonamento IQBrisk è stato disdetto.",
      "access": "Non riceverai altri addebiti. Mantieni l'accesso completo alla piattaforma fino al {date}.",
      "date": "Data della disdetta",
      "reference": "Riferimento della disdetta",
      "changedMind": "Hai cambiato idea? Scrivici a {email} e ripristineremo il tuo abbonamento."
    }
  }
}
````

### messages/de.json

````json
{
  "common": {
    "brand": "IQBrisk",
    "support": "Support",
    "logout": "Abmelden",
    "cancelSubscription": "Verträge hier kündigen",
    "disclaimer": "Nur für Bildungszwecke und zur Selbsteinschätzung. Kein medizinischer, psychologischer oder diagnostischer Test."
  },
  "nav": { "dashboard": "Übersicht", "courses": "Kurse", "tests": "Tests", "games": "Spiele", "account": "Konto" },
  "domains": { "reasoning": "Logisches Denken", "memory": "Gedächtnis", "attention": "Aufmerksamkeit", "speed": "Geschwindigkeit", "flexibility": "Flexibilität" },
  "login": {
    "title": "Bei IQBrisk anmelden",
    "subtitle": "Gib die E-Mail-Adresse ein, die du beim Bezahlen verwendet hast. Wir senden dir einen Anmeldelink.",
    "emailLabel": "E-Mail-Adresse",
    "submit": "Anmeldelink senden",
    "sent": "Falls ein Konto mit dieser E-Mail-Adresse existiert, ist ein Anmeldelink unterwegs. Bitte prüfe dein Postfach.",
    "expired": "Dieser Link ist abgelaufen oder ungültig. Fordere unten einen neuen an.",
    "pending": "Wir bestätigen noch deine Zahlung. Dein Zugangslink kommt in Kürze per E-Mail – oder fordere unten einen Anmeldelink an."
  },
  "dashboard": {
    "greeting": "Willkommen, {name}",
    "yourScore": "Dein IQ-Testergebnis",
    "percentile": "Geschätztes Perzentil: {percentile}",
    "takenOn": "Test abgeschlossen am {date}",
    "profileTitle": "Dein kognitives Profil",
    "viewCertificate": "Zertifikat ansehen",
    "downloadReport": "PDF-Bericht herunterladen",
    "showResult": "Mein Ergebnis anzeigen",
    "noResult": "Für dein Konto wurde noch kein abgeschlossener Test gefunden."
  },
  "result": {
    "title": "Dein Ergebnis ist da",
    "subtitle": "Dein IQ-Testergebnis",
    "percentile": "Geschätztes Perzentil: {percentile}",
    "download": "Zertifikat herunterladen",
    "share": "Ergebnis teilen",
    "copied": "Link kopiert!",
    "shareText": "Ich habe beim IQBrisk-Test {iq} Punkte erreicht. Schaffst du mehr?",
    "close": "Zu meiner Übersicht"
  },
  "inactive": {
    "title": "Deine Mitgliedschaft ist nicht aktiv",
    "body": "Dein Abonnement ist beendet, daher ist der Zugang pausiert. Brauchst du Hilfe? Schreib uns an {email}."
  },
  "email": {
    "greeting": "Hallo {name},",
    "footer": "Fragen? Schreib uns an {email}.",
    "receipt": {
      "subject": "Dein IQBrisk-Zahlungsbeleg",
      "intro": "Vielen Dank für deine Zahlung. Hier sind die Details:",
      "item": "IQBrisk-Testphase ({days} Tage)",
      "amount": "Bezahlter Betrag",
      "date": "Datum",
      "order": "Bestellnummer",
      "renewal": "Nach der Testphase verlängert sich dein Abonnement automatisch ab dem {date} zum Preis von {price} pro Monat, bis du kündigst. Du kannst jederzeit in deinem Konto kündigen."
    },
    "welcome": {
      "subject": "Dein IQ-Ergebnis ist da",
      "intro": "Willkommen bei IQBrisk! Dein IQ-Testergebnis:",
      "body": "Dein vollständiges kognitives Profil, dein Zertifikat, ein ausführlicher Bericht, Kurse und Denkspiele warten auf der Plattform auf dich.",
      "cta": "Meine IQBrisk-Plattform öffnen",
      "linkNote": "Dieser persönliche Link meldet dich automatisch an und ist 30 Tage gültig. Danach kannst du dich unter {url} mit deiner E-Mail-Adresse anmelden."
    },
    "login": {
      "subject": "Dein IQBrisk-Anmeldelink",
      "intro": "Klicke auf die Schaltfläche unten, um dich anzumelden. Der Link ist 1 Stunde gültig.",
      "cta": "Anmelden",
      "ignore": "Falls du diese E-Mail nicht angefordert hast, kannst du sie ignorieren."
    }
  }
}
````

### messages/en.json

````json
{
  "common": {
    "brand": "IQBrisk",
    "support": "Support",
    "logout": "Log out",
    "cancelSubscription": "Cancel subscription",
    "disclaimer": "For educational and self-understanding purposes only. Not a medical, psychological or diagnostic assessment."
  },
  "nav": { "dashboard": "Dashboard", "courses": "Courses", "tests": "Tests", "games": "Games", "account": "Account" },
  "domains": { "reasoning": "Reasoning", "memory": "Memory", "attention": "Attention", "speed": "Speed", "flexibility": "Flexibility" },
  "login": {
    "title": "Sign in to IQBrisk",
    "subtitle": "Enter the email you used at checkout and we'll send you a sign-in link.",
    "emailLabel": "Email address",
    "submit": "Send sign-in link",
    "sent": "If an account exists for this email, a sign-in link is on its way. Please check your inbox.",
    "expired": "This link has expired or is invalid. Request a new one below.",
    "pending": "We're still confirming your payment. Your access link will arrive by email shortly, or request a sign-in link below."
  },
  "dashboard": {
    "greeting": "Welcome, {name}",
    "yourScore": "Your IQ-style score",
    "percentile": "Estimated percentile: {percentile}",
    "takenOn": "Test completed on {date}",
    "profileTitle": "Your cognitive profile",
    "viewCertificate": "View certificate",
    "downloadReport": "Download PDF report",
    "showResult": "Show my result",
    "noResult": "We couldn't find a completed test for your account yet."
  },
  "result": {
    "title": "Your result is ready",
    "subtitle": "Your IQ-style score",
    "percentile": "Estimated percentile: {percentile}",
    "download": "Download certificate",
    "share": "Share result",
    "copied": "Link copied!",
    "shareText": "I scored {iq} on the IQBrisk test. Can you beat it?",
    "close": "Go to my dashboard"
  },
  "inactive": {
    "title": "Your membership isn't active",
    "body": "Your subscription has ended, so platform access is paused. Need help? Contact us at {email}."
  },
  "email": {
    "greeting": "Hi {name},",
    "footer": "Questions? Contact us at {email}.",
    "receipt": {
      "subject": "Your IQBrisk receipt",
      "intro": "Thank you for your payment. Here are your receipt details:",
      "item": "IQBrisk trial ({days} days)",
      "amount": "Amount paid",
      "date": "Date",
      "order": "Order ID",
      "renewal": "After your trial, your subscription renews automatically at {price} per month starting {date}, until you cancel. You can cancel anytime from your account page."
    },
    "welcome": {
      "subject": "Your IQ result is ready",
      "intro": "Welcome to IQBrisk! Your IQ-style score is:",
      "body": "Your full cognitive profile, certificate, detailed report, courses and brain games are waiting for you on the platform.",
      "cta": "Open my IQBrisk platform",
      "linkNote": "This personal link signs you in automatically and is valid for 30 days. After that, sign in at {url} with your email address."
    },
    "login": {
      "subject": "Your IQBrisk sign-in link",
      "intro": "Click the button below to sign in. This link is valid for 1 hour.",
      "cta": "Sign in",
      "ignore": "If you didn't request this email, you can safely ignore it."
    }
  }
}
````

### messages/es.json

````json
{
  "common": {
    "brand": "IQBrisk",
    "support": "Soporte",
    "logout": "Cerrar sesión",
    "cancelSubscription": "Cancelar suscripción",
    "disclaimer": "Solo con fines educativos y de autoconocimiento. No es una evaluación médica, psicológica ni diagnóstica."
  },
  "nav": { "dashboard": "Panel", "courses": "Cursos", "tests": "Tests", "games": "Juegos", "account": "Cuenta" },
  "domains": { "reasoning": "Razonamiento", "memory": "Memoria", "attention": "Atención", "speed": "Velocidad", "flexibility": "Flexibilidad" },
  "login": {
    "title": "Inicia sesión en IQBrisk",
    "subtitle": "Introduce el correo electrónico que usaste al pagar y te enviaremos un enlace de acceso.",
    "emailLabel": "Correo electrónico",
    "submit": "Enviar enlace de acceso",
    "sent": "Si existe una cuenta con este correo, te hemos enviado un enlace de acceso. Revisa tu bandeja de entrada.",
    "expired": "Este enlace ha caducado o no es válido. Solicita uno nuevo a continuación.",
    "pending": "Todavía estamos confirmando tu pago. Recibirás tu enlace de acceso por correo en breve, o solicita un enlace a continuación."
  },
  "dashboard": {
    "greeting": "Hola, {name}",
    "yourScore": "Tu puntuación de CI",
    "percentile": "Percentil estimado: {percentile}",
    "takenOn": "Test completado el {date}",
    "profileTitle": "Tu perfil cognitivo",
    "viewCertificate": "Ver certificado",
    "downloadReport": "Descargar informe PDF",
    "showResult": "Ver mi resultado",
    "noResult": "Aún no hemos encontrado un test completado en tu cuenta."
  },
  "result": {
    "title": "Tu resultado está listo",
    "subtitle": "Tu puntuación de CI",
    "percentile": "Percentil estimado: {percentile}",
    "download": "Descargar certificado",
    "share": "Compartir resultado",
    "copied": "¡Enlace copiado!",
    "shareText": "He sacado {iq} en el test de IQBrisk. ¿Puedes superarme?",
    "close": "Ir a mi panel"
  },
  "inactive": {
    "title": "Tu suscripción no está activa",
    "body": "Tu suscripción ha finalizado, por lo que el acceso está en pausa. ¿Necesitas ayuda? Escríbenos a {email}."
  },
  "email": {
    "greeting": "Hola, {name}:",
    "footer": "¿Tienes preguntas? Escríbenos a {email}.",
    "receipt": {
      "subject": "Tu recibo de IQBrisk",
      "intro": "Gracias por tu pago. Estos son los detalles de tu recibo:",
      "item": "Prueba de IQBrisk ({days} días)",
      "amount": "Importe pagado",
      "date": "Fecha",
      "order": "N.º de pedido",
      "renewal": "Al finalizar la prueba, tu suscripción se renovará automáticamente por {price} al mes a partir del {date}, hasta que la canceles. Puedes cancelarla en cualquier momento desde tu cuenta."
    },
    "welcome": {
      "subject": "Tu resultado de CI está listo",
      "intro": "¡Te damos la bienvenida a IQBrisk! Tu puntuación de CI es:",
      "body": "Tu perfil cognitivo completo, tu certificado, el informe detallado, los cursos y los juegos mentales te esperan en la plataforma.",
      "cta": "Abrir mi plataforma IQBrisk",
      "linkNote": "Este enlace personal inicia tu sesión automáticamente y es válido durante 30 días. Después, inicia sesión en {url} con tu correo electrónico."
    },
    "login": {
      "subject": "Tu enlace de acceso a IQBrisk",
      "intro": "Haz clic en el botón para iniciar sesión. Este enlace es válido durante 1 hora.",
      "cta": "Iniciar sesión",
      "ignore": "Si no has solicitado este correo, puedes ignorarlo."
    }
  }
}
````

### messages/fr.json

````json
{
  "common": {
    "brand": "IQBrisk",
    "support": "Assistance",
    "logout": "Se déconnecter",
    "cancelSubscription": "Résilier l'abonnement",
    "disclaimer": "À des fins éducatives et de connaissance de soi uniquement. Il ne s'agit pas d'une évaluation médicale, psychologique ou diagnostique."
  },
  "nav": { "dashboard": "Tableau de bord", "courses": "Cours", "tests": "Tests", "games": "Jeux", "account": "Compte" },
  "domains": { "reasoning": "Raisonnement", "memory": "Mémoire", "attention": "Attention", "speed": "Vitesse", "flexibility": "Flexibilité" },
  "login": {
    "title": "Connexion à IQBrisk",
    "subtitle": "Saisissez l'adresse e-mail utilisée lors du paiement et nous vous enverrons un lien de connexion.",
    "emailLabel": "Adresse e-mail",
    "submit": "Envoyer le lien de connexion",
    "sent": "Si un compte existe pour cette adresse, un lien de connexion est en route. Veuillez vérifier votre boîte de réception.",
    "expired": "Ce lien a expiré ou n'est pas valide. Demandez-en un nouveau ci-dessous.",
    "pending": "Nous confirmons encore votre paiement. Votre lien d'accès arrivera bientôt par e-mail, ou demandez un lien de connexion ci-dessous."
  },
  "dashboard": {
    "greeting": "Bienvenue, {name}",
    "yourScore": "Votre score de QI",
    "percentile": "Centile estimé : {percentile}",
    "takenOn": "Test terminé le {date}",
    "profileTitle": "Votre profil cognitif",
    "viewCertificate": "Voir le certificat",
    "downloadReport": "Télécharger le rapport PDF",
    "showResult": "Afficher mon résultat",
    "noResult": "Nous n'avons pas encore trouvé de test terminé pour votre compte."
  },
  "result": {
    "title": "Votre résultat est prêt",
    "subtitle": "Votre score de QI",
    "percentile": "Centile estimé : {percentile}",
    "download": "Télécharger le certificat",
    "share": "Partager le résultat",
    "copied": "Lien copié !",
    "shareText": "J'ai obtenu {iq} au test IQBrisk. Saurez-vous faire mieux ?",
    "close": "Accéder à mon tableau de bord"
  },
  "inactive": {
    "title": "Votre abonnement n'est pas actif",
    "body": "Votre abonnement a pris fin, l'accès à la plateforme est donc suspendu. Besoin d'aide ? Contactez-nous à {email}."
  },
  "email": {
    "greeting": "Bonjour {name},",
    "footer": "Des questions ? Contactez-nous à {email}.",
    "receipt": {
      "subject": "Votre reçu IQBrisk",
      "intro": "Merci pour votre paiement. Voici le détail de votre reçu :",
      "item": "Essai IQBrisk ({days} jours)",
      "amount": "Montant payé",
      "date": "Date",
      "order": "N° de commande",
      "renewal": "À la fin de votre essai, votre abonnement sera renouvelé automatiquement au prix de {price} par mois à partir du {date}, jusqu'à résiliation. Vous pouvez résilier à tout moment depuis votre page de compte."
    },
    "welcome": {
      "subject": "Votre résultat de QI est prêt",
      "intro": "Bienvenue sur IQBrisk ! Votre score de QI :",
      "body": "Votre profil cognitif complet, votre certificat, votre rapport détaillé, des cours et des jeux cérébraux vous attendent sur la plateforme.",
      "cta": "Ouvrir ma plateforme IQBrisk",
      "linkNote": "Ce lien personnel vous connecte automatiquement et reste valable 30 jours. Ensuite, connectez-vous sur {url} avec votre adresse e-mail."
    },
    "login": {
      "subject": "Votre lien de connexion IQBrisk",
      "intro": "Cliquez sur le bouton ci-dessous pour vous connecter. Ce lien est valable 1 heure.",
      "cta": "Se connecter",
      "ignore": "Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail."
    }
  }
}
````

### messages/it.json

````json
{
  "common": {
    "brand": "IQBrisk",
    "support": "Assistenza",
    "logout": "Esci",
    "cancelSubscription": "Disdici abbonamento",
    "disclaimer": "Solo a scopo educativo e di autoconoscenza. Non è una valutazione medica, psicologica o diagnostica."
  },
  "nav": { "dashboard": "Dashboard", "courses": "Corsi", "tests": "Test", "games": "Giochi", "account": "Account" },
  "domains": { "reasoning": "Ragionamento", "memory": "Memoria", "attention": "Attenzione", "speed": "Velocità", "flexibility": "Flessibilità" },
  "login": {
    "title": "Accedi a IQBrisk",
    "subtitle": "Inserisci l'email usata al momento del pagamento e ti invieremo un link di accesso.",
    "emailLabel": "Indirizzo email",
    "submit": "Invia link di accesso",
    "sent": "Se esiste un account con questa email, ti abbiamo inviato un link di accesso. Controlla la tua casella di posta.",
    "expired": "Questo link è scaduto o non è valido. Richiedine uno nuovo qui sotto.",
    "pending": "Stiamo ancora confermando il tuo pagamento. Riceverai a breve il link di accesso via email, oppure richiedi un link qui sotto."
  },
  "dashboard": {
    "greeting": "Ciao, {name}",
    "yourScore": "Il tuo punteggio QI",
    "percentile": "Percentile stimato: {percentile}",
    "takenOn": "Test completato il {date}",
    "profileTitle": "Il tuo profilo cognitivo",
    "viewCertificate": "Vedi certificato",
    "downloadReport": "Scarica il report PDF",
    "showResult": "Mostra il mio risultato",
    "noResult": "Non abbiamo ancora trovato un test completato per il tuo account."
  },
  "result": {
    "title": "Il tuo risultato è pronto",
    "subtitle": "Il tuo punteggio QI",
    "percentile": "Percentile stimato: {percentile}",
    "download": "Scarica certificato",
    "share": "Condividi risultato",
    "copied": "Link copiato!",
    "shareText": "Ho totalizzato {iq} al test di IQBrisk. Riesci a battermi?",
    "close": "Vai alla mia dashboard"
  },
  "inactive": {
    "title": "Il tuo abbonamento non è attivo",
    "body": "Il tuo abbonamento è terminato, quindi l'accesso è sospeso. Hai bisogno di aiuto? Scrivici a {email}."
  },
  "email": {
    "greeting": "Ciao {name},",
    "footer": "Domande? Scrivici a {email}.",
    "receipt": {
      "subject": "La tua ricevuta IQBrisk",
      "intro": "Grazie per il pagamento. Ecco i dettagli della ricevuta:",
      "item": "Prova IQBrisk ({days} giorni)",
      "amount": "Importo pagato",
      "date": "Data",
      "order": "ID ordine",
      "renewal": "Al termine della prova, il tuo abbonamento si rinnoverà automaticamente a {price} al mese a partire dal {date}, fino alla disdetta. Puoi disdire in qualsiasi momento dalla pagina del tuo account."
    },
    "welcome": {
      "subject": "Il tuo risultato QI è pronto",
      "intro": "Ti diamo il benvenuto su IQBrisk! Il tuo punteggio QI è:",
      "body": "Il tuo profilo cognitivo completo, il certificato, il report dettagliato, i corsi e i giochi per la mente ti aspettano sulla piattaforma.",
      "cta": "Apri la mia piattaforma IQBrisk",
      "linkNote": "Questo link personale ti fa accedere automaticamente ed è valido per 30 giorni. Dopo, accedi su {url} con il tuo indirizzo email."
    },
    "login": {
      "subject": "Il tuo link di accesso a IQBrisk",
      "intro": "Clicca sul pulsante qui sotto per accedere. Il link è valido per 1 ora.",
      "cta": "Accedi",
      "ignore": "Se non hai richiesto questa email, puoi ignorarla."
    }
  }
}
````

### next-env.d.ts

````ts
/// <reference types="next" />
/// <reference types="next/image-types/global" />
import "./.next/dev/types/routes.d.ts";
import "./.next/dev/types/root-params.d.ts";

// NOTE: This file should not be edited
// see https://nextjs.org/docs/app/api-reference/config/typescript for more information.
````

### next.config.ts

````ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
};

export default withNextIntl(nextConfig);
````

### package-lock.json

Omitted. This is a generated lockfile, not application code.

### package.json

````json
{
  "name": "iqbrisk-platform",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "db:push": "drizzle-kit push",
    "snapshot": "node scripts/export-snapshot.mjs"
  },
  "dependencies": {
    "better-sqlite3": "^13.2.0",
    "drizzle-orm": "^0.45.4",
    "jose": "^6.2.18",
    "next": "16.4.6",
    "next-intl": "^4.15.3",
    "react": "19.3.0",
    "react-dom": "19.3.0",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.3.5",
    "@types/better-sqlite3": "^9.6.0",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "drizzle-kit": "^0.31.11",
    "eslint": "^9",
    "eslint-config-next": "16.4.6",
    "tailwindcss": "^4.3.3",
    "typescript": "^5"
  }
}
````

### postcss.config.mjs

````js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
````

### public/dev-quiz.html

````html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Dev quiz (stand-in)</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 480px; margin: 40px auto; padding: 0 16px; }
    button { padding: 10px 16px; margin-top: 12px; cursor: pointer; }
    input[type=email] { width: 100%; padding: 8px; box-sizing: border-box; }
    label { display: block; margin-top: 12px; font-size: 14px; }
    .hidden { display: none; }
    #log { white-space: pre-wrap; background: #f1f5f9; padding: 8px; font-size: 12px; margin-top: 16px; }
  </style>
</head>
<body>
  <h1>Dev quiz (stand-in)</h1>
  <p>Talks to the platform exactly like the real quiz will (same API contract).</p>

  <section id="step1"><button id="finish">1. Simulate a finished quiz</button></section>

  <section id="step2" class="hidden">
    <p><strong>Your result is ready.</strong></p>
    <input id="email" type="email" placeholder="you@example.com" />
    <label><input id="consent" type="checkbox" /> I agree to a $0.99 trial that renews at $39.99/month until cancelled.</label>
    <label><input id="waiver" type="checkbox" /> I request immediate access and acknowledge that I lose my right of withdrawal.</label>
    <button id="pay">2. Continue to payment</button>
  </section>

  <div id="log"></div>

  <script>
    const API = ""; // same origin in dev
    const $ = (id) => document.getElementById(id);
    const log = (m) => ($("log").textContent += m + "\n");
    const showStep2 = () => { $("step1").classList.add("hidden"); $("step2").classList.remove("hidden"); };

    // mirrors content/answer-key.json
    const KEY = { q01: "b", q02: "d", q03: "a", q04: "c", q05: "b", q06: "a", q07: "d", q08: "c", q09: "a", q10: "b" };

    if (new URLSearchParams(location.search).get("checkout") === "cancelled" && localStorage.getItem("iqb_attempt_id")) {
      showStep2();
      log("Checkout cancelled → reusing attempt " + localStorage.getItem("iqb_attempt_id"));
    }

    $("finish").onclick = async () => {
      const answers = Object.entries(KEY).map(([questionId, correct]) => ({
        questionId,
        answerId: Math.random() < 0.7 ? correct : "x",
        timeMs: 5000 + Math.round(Math.random() * 20000),
      }));
      const now = new Date();
      const res = await fetch(API + "/api/quiz/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizVersion: "dev",
          startedAt: new Date(now.getTime() - 600000).toISOString(),
          finishedAt: now.toISOString(),
          answers,
        }),
      });
      const data = await res.json();
      log("complete → " + JSON.stringify(data));
      if (data.attemptId) { localStorage.setItem("iqb_attempt_id", data.attemptId); showStep2(); }
    };

    $("pay").onclick = async () => {
      const res = await fetch(API + "/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: localStorage.getItem("iqb_attempt_id"),
          email: $("email").value,
          consent: $("consent").checked,
          withdrawalConsent: $("waiver").checked,
          locale: navigator.language,
        }),
      });
      const data = await res.json();
      log("checkout → " + JSON.stringify(data));
      if (data.checkoutUrl) location.href = data.checkoutUrl;
    };
  </script>
</body>
</html>
````

### README.md

````markdown
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
````

### scripts/export-snapshot.mjs

````js
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputName = "PROJECT_CONTEXT.md";
const outputPath = path.join(root, outputName);

const skipDirs = new Set(["node_modules", ".next", "out", "coverage", ".git", ".idea", "data"]);
const extensions = new Set([".ts", ".tsx", ".js", ".mjs", ".css", ".json", ".html", ".md"]);
const omitBodies = new Set(["package-lock.json", outputName]);

const description = `IQBrisk is a membership platform in this folder (\`iqbrisk-platform\`). The git repo root is the parent \`Web\` folder, which only holds git metadata and IDE files.

Stack: Next.js 16 (App Router), React 19, next-intl, SQLite through Drizzle and better-sqlite3, magic-link sessions (jose), Zod. Payments use a fake provider in development.

Locales: en, de, fr, es, it. Shared copy lives in \`messages/<locale>.json\`. Account copy is in \`messages/account/\`, cancellation copy in \`messages/cancel/\`. \`src/i18n/messages.ts\` loads and merges those files.

Members sign in with an emailed link, not by typing an email alone. A session lasts 30 days. The account page edits avatar, username, and language. Cancellation is reason, feedback, an optional counter-offer (only when \`CANCEL_OFFER_PERCENT\` is set), then confirm. Access continues until the end of the current period. The German confirm button is "Jetzt kündigen".

Run the app with \`npm run dev\` from this folder. Apply schema changes with \`npm run db:push\`.
`;

function walk(dir, files) {
  for (const name of readdirSync(dir)) {
    if (skipDirs.has(name)) continue;
    const full = path.join(dir, name);
    const rel = path.relative(root, full).split(path.sep).join("/");
    const info = statSync(full);
    if (info.isDirectory()) {
      walk(full, files);
      continue;
    }
    if (name.startsWith(".env")) {
      files.push({ rel, kind: "env" });
      continue;
    }
    const ext = path.extname(name);
    if (!extensions.has(ext)) continue;
    if (omitBodies.has(name) || omitBodies.has(rel)) {
      files.push({ rel, kind: "omitted" });
      continue;
    }
    files.push({ rel, kind: "source", full });
  }
}

function envLines(full) {
  return readFileSync(full, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith("#"))
    .map((line) => {
      const eq = line.indexOf("=");
      const key = (eq === -1 ? line : line.slice(0, eq)).trim();
      return key ? `${key}=[redacted]` : null;
    })
    .filter(Boolean);
}

function fenceFor(text) {
  const runs = text.match(/`{3,}/g) ?? [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 3);
  return "`".repeat(longest + 1);
}

function language(rel) {
  const ext = path.extname(rel).slice(1);
  if (ext === "mjs") return "js";
  if (ext === "md") return "markdown";
  return ext;
}

const files = [];
walk(root, files);
files.sort((a, b) => a.rel.localeCompare(b.rel));

const tree = files.map((file) => {
  const note = file.kind === "omitted" ? "  (omitted: generated lockfile)" : file.kind === "env" ? "  (names only, values redacted)" : "";
  return `${file.rel}${note}`;
});

const parts = [
  "# IQBrisk project context",
  "",
  description.trim(),
  "",
  "## Project tree",
  "",
  "```text",
  ...tree,
  "```",
  "",
  "## Files",
  "",
];

for (const file of files) {
  parts.push(`### ${file.rel}`, "");
  if (file.kind === "omitted") {
    parts.push("Omitted. This is a generated lockfile, not application code.", "");
    continue;
  }
  if (file.kind === "env") {
    const lines = envLines(path.join(root, file.rel));
    parts.push("Values are redacted. Only the variable names are listed.", "", "```text", ...lines, "```", "");
    continue;
  }
  const text = readFileSync(file.full);
  if (text.includes(0)) {
    parts.push("Skipped: file looks binary.", "");
    continue;
  }
  const source = text.toString("utf8").replace(/\r\n/g, "\n");
  const fence = fenceFor(source);
  parts.push(`${fence}${language(file.rel)}`, source.endsWith("\n") ? source.slice(0, -1) : source, fence, "");
}

writeFileSync(outputPath, parts.join("\n"), "utf8");
const bytes = statSync(outputPath).size;
const included = files.filter((file) => file.kind === "source").length;
console.log(`${outputPath}`);
console.log(`${included} source files, ${bytes} bytes`);
````

### src/app/(platform)/account/actions.ts

````ts
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { LOCALE_COOKIE, normalizeLocale } from "@/i18n/locales";
import { requireUser } from "@/lib/auth/session";
import { isAvatarId } from "@/lib/avatars";
import { config } from "@/lib/config";

// Letters in any language (José, Müller), digits, spaces, . _ -
const USERNAME_RE = /^[\p{L}\p{N} ._-]{2,24}$/u;

export async function updateProfile(formData: FormData) {
  const user = await requireUser();
  const username = String(formData.get("username") ?? "").trim().replace(/\s+/g, " ");
  const avatar = String(formData.get("avatar") ?? "");

  if (!USERNAME_RE.test(username)) redirect("/account?error=username");

  db.update(users)
    .set({ username, avatar: isAvatarId(avatar) ? avatar : user.avatar })
    .where(eq(users.id, user.id))
    .run();

  revalidatePath("/", "layout"); // refreshes the avatar + name in the header
  redirect("/account?saved=1");
}

export async function updateLanguage(formData: FormData) {
  const user = await requireUser();
  const locale = normalizeLocale(String(formData.get("locale") ?? ""));

  if (locale) {
    db.update(users).set({ locale }).where(eq(users.id, user.id)).run(); // future emails use it too
    (await cookies()).set(LOCALE_COOKIE, locale, {
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: config.auth.sessionMaxAgeSeconds,
    });
  }

  revalidatePath("/", "layout");
  redirect("/account?saved=1");
}
````

### src/app/(platform)/account/cancel/actions.ts

````ts
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { cancellations, subscriptions } from "@/db/schema";
import { requireMember } from "@/lib/auth/session";
import { CANCEL_REASONS } from "@/lib/cancel";
import { sendCancellationEmail } from "@/lib/email";
import { getPaymentProvider } from "@/lib/payments";
import { availableOffer } from "@/lib/retention";

const Input = z.object({
  reason: z.enum(CANCEL_REASONS).optional(),
  feedback: z.string().trim().max(2000).optional(),
  offerShown: z.boolean().optional(),
});

function parse(raw: unknown): z.infer<typeof Input> {
  const parsed = Input.safeParse(raw);
  return parsed.success ? parsed.data : {};
}

type Result = { error: true } | undefined;

export async function confirmCancellation(raw: unknown): Promise<Result> {
  const { user, subscription } = await requireMember();
  const input = parse(raw);

  if (subscription.status !== "canceling") {
    try {
      if (subscription.providerSubscriptionId) {
        await getPaymentProvider().cancelAtPeriodEnd(subscription.providerSubscriptionId);
      }
    } catch (err) {
      console.error("[cancel] provider error", err);
      return { error: true };
    }

    const canceledAt = new Date();
    const reference = crypto.randomUUID();
    db.transaction((tx) => {
      tx.update(subscriptions).set({ status: "canceling", canceledAt }).where(eq(subscriptions.id, subscription.id)).run();
      tx.insert(cancellations)
        .values({
          id: reference,
          userId: user.id,
          subscriptionId: subscription.id,
          reason: input.reason ?? "none",
          suggestion: input.feedback || null,
          offerShown: input.offerShown ?? false,
          offerAccepted: false,
        })
        .run();
    });

    try {
      await sendCancellationEmail(user, { accessUntil: subscription.currentPeriodEnd, canceledAt, reference });
    } catch (err) {
      console.error("[cancel] email failed", err);
    }
  }

  revalidatePath("/", "layout");
  redirect("/account/cancel/done");
}

export async function acceptRetentionOffer(raw: unknown): Promise<Result> {
  const { user, subscription } = await requireMember();
  const offer = availableOffer(user.id);
  if (!offer || subscription.status === "canceling") redirect("/account");
  const input = parse(raw);

  try {
    if (subscription.providerSubscriptionId) {
      await getPaymentProvider().applyRetentionOffer(subscription.providerSubscriptionId, offer);
    }
  } catch (err) {
    console.error("[cancel] offer error", err);
    return { error: true };
  }

  db.insert(cancellations)
    .values({
      id: crypto.randomUUID(),
      userId: user.id,
      subscriptionId: subscription.id,
      reason: input.reason ?? "none",
      suggestion: input.feedback || null,
      offerShown: true,
      offerAccepted: true,
    })
    .run();

  redirect("/account/cancel/done?offer=1");
}
````

### src/app/(platform)/account/cancel/CancelFlow.tsx

````tsx
"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { CANCEL_REASONS, type CancelReason } from "@/lib/cancel";
import { acceptRetentionOffer, confirmCancellation } from "./actions";

type Offer = { percentOff: number; months: number } | null;
type Step = "reason" | "feedback" | "offer" | "confirm";
type Props = { accessUntil: string; offer: Offer; supportEmail: string };

export function CancelFlow({ accessUntil, offer, supportEmail }: Props) {
  const t = useTranslations("cancel");
  const steps: Step[] = offer ? ["reason", "feedback", "offer", "confirm"] : ["reason", "feedback", "confirm"];

  const [step, setStep] = useState<Step>("reason");
  const [reason, setReason] = useState<CancelReason>();
  const [feedback, setFeedback] = useState("");
  const [offerShown, setOfferShown] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  const index = steps.indexOf(step);
  const nextStep = steps[index + 1];
  const prevStep = steps[index - 1];

  function goTo(next: Step) {
    if (next === "offer") setOfferShown(true);
    setError(false);
    setStep(next);
  }

  function run(action: () => Promise<{ error: true } | undefined>) {
    setError(false);
    startTransition(async () => {
      const res = await action();
      if (res?.error) setError(true);
    });
  }

  const cancelNow = () => run(() => confirmCancellation({ reason, feedback, offerShown }));
  const keepWithOffer = () => run(() => acceptRetentionOffer({ reason, feedback }));

  return (
    <div className="mx-auto max-w-2xl">
      <span className="eyebrow">{t("title")}</span>

      <div className="card card-glow mt-4 p-6 md:p-8">
        <p className="text-xs font-bold tracking-wider text-muted uppercase">
          {t("stepOf", { current: index + 1, total: steps.length })}
        </p>
        <div className="track mt-3">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${((index + 1) / steps.length) * 100}%`,
              background: "linear-gradient(90deg, var(--iq-primary), var(--iq-accent))",
            }}
          />
        </div>

        {step === "reason" && (
          <section className="mt-6">
            <h1 className="text-2xl font-extrabold">{t("reason.title")}</h1>
            <p className="mt-2 text-muted">{t("reason.subtitle")}</p>
            <div className="mt-6 grid gap-3">
              {CANCEL_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                    reason === r ? "border-brand bg-brand-soft" : "border-line hover:bg-surface-2"
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="accent-brand"
                  />
                  <span className="font-semibold">{t(`reason.options.${r}`)}</span>
                </label>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => goTo(nextStep)} className="btn btn-primary">
                {t("continue")}
              </button>
              <button type="button" onClick={() => goTo("confirm")} className="btn btn-secondary">
                {t("skip")}
              </button>
            </div>
          </section>
        )}

        {step === "feedback" && (
          <section className="mt-6">
            <h1 className="text-2xl font-extrabold">{t("feedback.title")}</h1>
            <p className="mt-2 text-muted">{t("feedback.subtitle")}</p>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              maxLength={2000}
              rows={5}
              placeholder={t("feedback.placeholder")}
              className="input mt-6 min-h-32 py-3"
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => goTo(nextStep)} className="btn btn-primary">
                {t("continue")}
              </button>
              {nextStep !== "confirm" && (
                <button type="button" onClick={() => goTo("confirm")} className="btn btn-secondary">
                  {t("skip")}
                </button>
              )}
              <button type="button" onClick={() => goTo(prevStep)} className="btn btn-ghost">
                {t("back")}
              </button>
            </div>
          </section>
        )}

        {step === "offer" && offer && (
          <section className="mt-6 text-center">
            <h1 className="text-2xl font-extrabold">{t("offer.title")}</h1>
            <p className="mt-6 text-6xl font-extrabold text-brand">−{offer.percentOff}%</p>
            <p className="mx-auto mt-4 max-w-md text-muted">
              {t("offer.body", { percent: offer.percentOff, months: offer.months })}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button type="button" disabled={pending} onClick={keepWithOffer} className="btn btn-primary">
                {t("offer.accept")}
              </button>
              <button type="button" disabled={pending} onClick={() => goTo("confirm")} className="btn btn-secondary">
                {t("offer.decline")}
              </button>
            </div>
          </section>
        )}

        {step === "confirm" && (
          <section className="mt-6">
            <h1 className="text-2xl font-extrabold">{t("confirm.title")}</h1>
            <p className="mt-3 text-muted">{t("confirm.body", { date: accessUntil })}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" disabled={pending} onClick={cancelNow} className="btn bg-danger text-white">
                {pending ? t("confirm.working") : t("confirm.button")}
              </button>
              <button type="button" disabled={pending} onClick={() => goTo(prevStep)} className="btn btn-ghost">
                {t("back")}
              </button>
            </div>
          </section>
        )}

        {error && <p className="notice mt-6 bg-red-50 text-red-800">{t("error", { email: supportEmail })}</p>}
      </div>

      <div className="mt-6 text-center">
        <Link href="/dashboard" className="text-sm font-semibold text-muted hover:text-ink">
          {t("keep")}
        </Link>
      </div>
    </div>
  );
}
````

### src/app/(platform)/account/cancel/done/page.tsx

````tsx
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";

type Props = { searchParams: Promise<{ offer?: string }> };

export default async function CancelDonePage({ searchParams }: Props) {
  const { user, subscription } = await requireMember();
  const { offer } = await searchParams;
  const t = await getTranslations("cancel");
  const format = await getFormatter();

  if (offer === "1") {
    return <Panel title={t("offer.accepted")} lines={[t("offer.acceptedBody")]} cta={t("done.cta")} />;
  }

  if (subscription.status !== "canceling") redirect("/account");
  const date = format.dateTime(subscription.currentPeriodEnd, { dateStyle: "long" });

  return (
    <Panel
      title={t("done.title")}
      lines={[t("done.body", { date }), t("done.emailSent", { email: user.email })]}
      cta={t("done.cta")}
    />
  );
}

function Panel({ title, lines, cta }: { title: string; lines: string[]; cta: string }) {
  return (
    <div className="mx-auto max-w-xl">
      <div className="card card-glow p-8 text-center md:p-10">
        <span className="icon-tile mx-auto">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-extrabold">{title}</h1>
        {lines.map((line) => (
          <p key={line} className="mt-3 text-muted">
            {line}
          </p>
        ))}
        <Link href="/dashboard" className="btn btn-primary mt-8">
          {cta}
        </Link>
      </div>
    </div>
  );
}
````

### src/app/(platform)/account/cancel/page.tsx

````tsx
import { getFormatter } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { availableOffer } from "@/lib/retention";
import { CancelFlow } from "./CancelFlow";

export default async function CancelPage() {
  const { user, subscription } = await requireMember();
  if (subscription.status === "canceling") redirect("/account");
  const format = await getFormatter();

  return (
    <CancelFlow
      accessUntil={format.dateTime(subscription.currentPeriodEnd, { dateStyle: "long" })}
      offer={availableOffer(user.id)}
      supportEmail={config.supportEmail}
    />
  );
}
````

### src/app/(platform)/account/page.tsx

````tsx
import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { LOCALES, type Locale } from "@/i18n/locales";
import { requireMember } from "@/lib/auth/session";
import { AVATARS } from "@/lib/avatars";
import { config } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { updateLanguage, updateProfile } from "./actions";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
};

const STATUS_BADGE: Record<string, string> = {
  trialing: "bg-brand-soft text-brand",
  active: "bg-emerald-100 text-emerald-800",
  canceling: "bg-amber-100 text-amber-800",
  canceled: "bg-surface-3 text-muted",
  past_due: "bg-red-100 text-red-800",
};

type Props = { searchParams: Promise<{ saved?: string; error?: string }> };

export default async function AccountPage({ searchParams }: Props) {
  const { user, subscription } = await requireMember();
  const sp = await searchParams;
  const t = await getTranslations("account");
  const format = await getFormatter();
  const locale = await getLocale();

  const price = formatMoney(config.pricing.monthlyCents, config.pricing.currency, locale);
  const date = format.dateTime(subscription.currentPeriodEnd, { dateStyle: "long" });
  const statusLine =
    subscription.status === "trialing"
      ? t("membership.trialEnds", { date, price })
      : subscription.status === "canceling"
        ? t("membership.accessUntil", { date })
        : t("membership.renews", { date });

  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">{t("title")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{user.username}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>

      {sp.saved && <p className="notice">{t("saved")}</p>}
      {sp.error === "username" && <p className="notice bg-red-50 text-red-800">{t("errorUsername")}</p>}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Profile: avatar + username */}
        <form action={updateProfile} className="card card-glow space-y-6 p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("profile.title")}</h2>

          <fieldset>
            <legend className="text-sm font-semibold">{t("profile.avatar")}</legend>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {AVATARS.map((a) => (
                <label key={a.id} className="cursor-pointer justify-self-center">
                  <input
                    type="radio"
                    name="avatar"
                    value={a.id}
                    defaultChecked={a.id === user.avatar}
                    className="peer sr-only"
                  />
                  <span className="flex rounded-full p-1 ring-2 ring-transparent transition peer-checked:ring-brand peer-focus-visible:ring-brand/40 hover:scale-105">
                    <Avatar id={a.id} size={44} />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="username" className="block text-sm font-semibold">
              {t("profile.username")}
            </label>
            <input
              id="username"
              name="username"
              defaultValue={user.username}
              required
              maxLength={24}
              autoComplete="nickname"
              className="input"
            />
          </div>

          <button className="btn btn-primary">{t("profile.save")}</button>
        </form>

        <div className="space-y-6">
          {/* Email (read-only) */}
          <section className="card p-6">
            <h2 className="text-lg font-bold">{t("email.title")}</h2>
            <p className="mt-3 font-semibold break-all">{user.email}</p>
            <p className="mt-1 text-sm text-muted">{t("email.hint")}</p>
          </section>

          {/* Language */}
          <section className="card p-6">
            <h2 className="text-lg font-bold">{t("language.title")}</h2>
            <form action={updateLanguage} className="mt-4 flex gap-3">
              <select name="locale" defaultValue={locale} aria-label={t("language.title")} className="input min-w-0">
                {LOCALES.map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGE_NAMES[l]}
                  </option>
                ))}
              </select>
              <button className="btn btn-secondary shrink-0">{t("language.save")}</button>
            </form>
          </section>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Membership */}
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("membership.title")}</h2>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <p className="font-bold">{t("membership.plan")}</p>
              <p className="text-sm text-muted">{t("membership.price", { price })}</p>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${STATUS_BADGE[subscription.status] ?? ""}`}>
              {t(`membership.status.${subscription.status}`)}
            </span>
          </div>
          <p className="mt-4 text-sm text-muted">{statusLine}</p>
        </section>

        {/* Support */}
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("support.title")}</h2>
          <p className="mt-3 text-muted">{t("support.body")}</p>
          <p className="mt-3 font-semibold">{config.supportEmail}</p>
          <a href={`mailto:${config.supportEmail}`} className="btn btn-secondary mt-5">
            {t("support.cta")}
          </a>
        </section>
      </div>

      {/* Cancel: kept at the bottom */}
      <section className="card border-dashed p-6 md:p-8">
        <h2 className="text-lg font-bold">{t("danger.title")}</h2>
        <p className="mt-2 text-sm text-muted">{t("danger.body")}</p>
        {subscription.status === "canceling" ? (
          <p className="notice mt-5">{t("danger.alreadyCanceled")}</p>
        ) : (
          <Link href="/account/cancel" className="btn btn-secondary mt-5">
            {t("danger.cta")}
          </Link>
        )}
      </section>
    </div>
  );
}
````

### src/app/(platform)/dashboard/actions.ts

````ts
"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

export async function markResultSeen() {
  const user = await getCurrentUser();
  if (!user || user.resultSeenAt) return;
  db.update(users).set({ resultSeenAt: new Date() }).where(eq(users.id, user.id)).run();
}
````

### src/app/(platform)/dashboard/page.tsx

````tsx
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { DomainBars } from "@/components/DomainBars";
import { ResultModal } from "@/components/ResultModal";
import { ScoreRing } from "@/components/ScoreRing";
import { requireMember } from "@/lib/auth/session";
import { appUrl } from "@/lib/config";
import { getLatestAttempt } from "@/lib/queries";

type Props = { searchParams: Promise<{ welcome?: string }> };

const EXPLORE = [
  { href: "/courses", key: "courses" },
  { href: "/tests", key: "tests" },
  { href: "/games", key: "games" },
] as const;

const ICONS: Record<(typeof EXPLORE)[number]["key"], React.ReactNode> = {
  courses: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  tests: (
    <>
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </>
  ),
  games: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
};

export default async function DashboardPage({ searchParams }: Props) {
  const { user } = await requireMember(); // also checked per page: layouts don't re-run on client navigation
  const { welcome } = await searchParams;
  const attempt = getLatestAttempt(user.id);
  const t = await getTranslations("dashboard");
  const tn = await getTranslations("nav");
  const format = await getFormatter();

  if (!attempt) return <div className="card p-8 text-muted">{t("noResult")}</div>;

  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">{tn("dashboard")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("greeting", { name: user.username })}</h1>
      </div>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card card-glow p-6 md:p-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ScoreRing value={attempt.iqScore} fill={attempt.percentile} />
            <div className="text-center sm:text-left">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("yourScore")}</p>
              <p className="mt-2 text-xl font-extrabold">{t("percentile", { percentile: attempt.percentile })}</p>
              <p className="mt-1 text-sm text-muted-2">
                {t("takenOn", { date: format.dateTime(attempt.createdAt, { dateStyle: "long" }) })}
              </p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/result" className="btn btn-primary">
              {t("viewCertificate")}
            </Link>
            <a href={`/api/report/${attempt.id}`} className="btn btn-secondary">
              {t("downloadReport")}
            </a>
            <ResultModal
              iq={attempt.iqScore}
              percentile={attempt.percentile}
              shareUrl={appUrl(`/share/${attempt.id}`)}
              certificateUrl={`/api/certificate/${attempt.id}`}
              openOnLoad={welcome === "1" || !user.resultSeenAt}
              triggerLabel={t("showResult")}
            />
          </div>
        </div>

        <div className="card p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("profileTitle")}</h2>
          <div className="mt-6">
            <DomainBars scores={attempt.domainScores} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {EXPLORE.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className="icon-tile">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[item.key]}
              </svg>
            </span>
            <span className="font-bold">{tn(item.key)}</span>
            <span className="ml-auto inline-block text-muted-2 transition group-hover:translate-x-1 group-hover:text-brand">→</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
````

### src/app/(platform)/layout.tsx

````tsx
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireMember();
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");

  const items = [
    { href: "/dashboard", label: t("dashboard") },
    { href: "/courses", label: t("courses") },
    { href: "/tests", label: t("tests") },
    { href: "/games", label: t("games") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="site-header">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-6 px-5">
          <Logo href="/dashboard" />
          <NavLinks items={items} className="hidden items-center gap-1 md:flex" />
          <Link
            href="/account"
            className="ml-auto flex items-center gap-3 rounded-full border border-line bg-surface py-1 pr-4 pl-1 text-sm font-semibold transition hover:shadow-soft"
          >
            <Avatar id={user.avatar} size={32} />
            <span className="max-w-[9rem] truncate">{user.username}</span>
          </Link>
        </div>
        <NavLinks items={items} className="flex gap-1 overflow-x-auto px-4 pb-3 md:hidden" />
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:py-12">{children}</main>

      <footer className="border-t border-line bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 pt-8 pb-4 text-sm text-muted md:flex-row md:items-center">
          <span>
            {tc("support")}:{" "}
            <a href={`mailto:${config.supportEmail}`} className="font-semibold text-brand hover:underline">
              {config.supportEmail}
            </a>
          </span>
          <form action="/api/auth/logout" method="post">
            <button className="hover:text-ink">{tc("logout")}</button>
          </form>
          <Link href="/account/cancel" className="text-muted-2 hover:text-ink md:ml-auto">
            {tc("cancelSubscription")}
          </Link>
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-muted-2">{tc("disclaimer")}</p>
      </footer>
    </div>
  );
}
````

### src/app/api/auth/enter/route.ts

````ts
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { attachSession } from "@/lib/auth/session";
import { verifyToken } from "@/lib/auth/tokens";
import { appUrl } from "@/lib/config";

/** Login links from emails (30-day welcome link, 1-hour login link) land here. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const claims = token ? await verifyToken(token, "login") : null;
  const user = claims ? db.select().from(users).where(eq(users.id, claims.userId)).get() : undefined;

  if (!claims || !user || user.tokenVersion !== claims.tokenVersion) {
    return NextResponse.redirect(appUrl("/login?error=expired"));
  }
  return attachSession(NextResponse.redirect(appUrl("/dashboard")), user);
}
````

### src/app/api/auth/handoff/route.ts

````ts
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { checkouts, users } from "@/db/schema";
import { attachSession } from "@/lib/auth/session";
import { appUrl, config } from "@/lib/config";
import { fulfillCheckout } from "@/lib/fulfillment";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The payment provider redirects here after a successful payment. */
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref");
  if (!ref) return NextResponse.redirect(appUrl("/login"));

  // The provider may confirm the payment a few seconds after redirecting: retry briefly
  let result = await fulfillCheckout(ref);
  for (let i = 0; i < 5 && result.status === "unpaid"; i++) {
    await sleep(1500);
    result = await fulfillCheckout(ref);
  }
  if (result.status === "not_found") return NextResponse.redirect(appUrl("/login"));
  if (result.status === "unpaid") return NextResponse.redirect(appUrl("/login?pending=1"));

  const checkout = db.select().from(checkouts).where(eq(checkouts.id, ref)).get();
  const user = db.select().from(users).where(eq(users.id, result.userId)).get();
  const isFresh = !!checkout?.fulfilledAt && Date.now() - checkout.fulfilledAt.getTime() < config.auth.handoffWindowMs;
  if (!user || !isFresh) return NextResponse.redirect(appUrl("/login"));

  return attachSession(NextResponse.redirect(appUrl("/dashboard?welcome=1")), user);
}
````

### src/app/api/auth/logout/route.ts

````ts
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { appUrl } from "@/lib/config";

export async function POST() {
  const res = NextResponse.redirect(appUrl("/login"), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
````

### src/app/api/checkout/route.ts

````ts
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { checkouts, quizAttempts } from "@/db/schema";
import { DEFAULT_LOCALE, localeFromAcceptLanguage, normalizeLocale } from "@/i18n/locales";
import { appUrl, config, quizCancelUrl } from "@/lib/config";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { getPaymentProvider } from "@/lib/payments";

const Body = z.object({
  attemptId: z.string().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  consent: z.literal(true),
  withdrawalConsent: z.boolean().optional(),
  locale: z.string().max(35).optional(),
});

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(req, 400, "invalid_body", "Invalid email or missing consent.");

  const { attemptId, email, locale, withdrawalConsent } = parsed.data;
  const attempt = db.select({ id: quizAttempts.id }).from(quizAttempts).where(eq(quizAttempts.id, attemptId)).get();
  if (!attempt) return jsonError(req, 404, "attempt_not_found", "Unknown attemptId.");

  const provider = getPaymentProvider();
  const now = new Date();
  const checkout = db
    .insert(checkouts)
    .values({
      id: crypto.randomUUID(),
      attemptId,
      email,
      locale: normalizeLocale(locale) ?? localeFromAcceptLanguage(req.headers.get("accept-language")) ?? DEFAULT_LOCALE,
      provider: provider.name,
      amountCents: config.pricing.trialCents,
      currency: config.pricing.currency,
      consentAt: now,
      withdrawalWaiverAt: withdrawalConsent ? now : null,
    })
    .returning()
    .get();

  try {
    const { url, providerRef } = await provider.createCheckout({
      checkout,
      successUrl: appUrl(`/api/auth/handoff?ref=${checkout.id}`),
      cancelUrl: quizCancelUrl(),
    });
    if (providerRef) db.update(checkouts).set({ providerRef }).where(eq(checkouts.id, checkout.id)).run();
    return jsonResponse(req, { checkoutUrl: url });
  } catch (err) {
    console.error("[checkout]", err);
    return jsonError(req, 502, "payment_unavailable", "Could not start checkout. Please try again.");
  }
}
````

### src/app/api/payments/fake/pay/route.ts

````ts
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { appUrl, config } from "@/lib/config";
import { fulfillCheckout } from "@/lib/fulfillment";

/** Simulates "user paid + provider webhook arrived". Dev only. */
export async function POST(req: Request) {
  if (config.paymentProvider !== "fake") return new Response("Not found", { status: 404 });

  const form = await req.formData();
  const ref = String(form.get("ref") ?? "");
  db.update(checkouts)
    .set({ status: "paid" })
    .where(and(eq(checkouts.id, ref), eq(checkouts.status, "pending")))
    .run();
  await fulfillCheckout(ref);

  return NextResponse.redirect(appUrl(`/api/auth/handoff?ref=${encodeURIComponent(ref)}`), 303);
}
````

### src/app/api/quiz/complete/route.ts

````ts
import { z } from "zod";
import { db } from "@/db";
import { quizAttempts } from "@/db/schema";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { scoreAttempt } from "@/lib/scoring";

const Body = z.object({
  quizVersion: z.string().min(1).max(50),
  startedAt: z.string().max(40).optional(),
  finishedAt: z.string().max(40).optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(100),
        answerId: z.string().min(1).max(100),
        timeMs: z.number().min(0).max(3_600_000).transform((v) => Math.round(v)),
      }),
    )
    .min(1)
    .max(500),
  utm: z.record(z.string(), z.string().max(300)).optional(),
});

const toDate = (v?: string) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(req, 400, "invalid_body", "Request body does not match the contract.");

  const { quizVersion, answers, startedAt, finishedAt, utm } = parsed.data;
  const score = scoreAttempt(answers);
  const id = crypto.randomUUID();

  db.insert(quizAttempts)
    .values({
      id,
      quizVersion,
      answers,
      iqScore: score.iq,
      percentile: score.percentile,
      domainScores: score.domains,
      utm: utm ?? null,
      startedAt: toDate(startedAt),
      finishedAt: toDate(finishedAt),
    })
    .run();

  return jsonResponse(req, { attemptId: id });
}
````

### src/app/fake-checkout/page.tsx

````tsx
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { config, quizCancelUrl } from "@/lib/config";
import { formatMoney } from "@/lib/format";

type Props = { searchParams: Promise<{ ref?: string }> };

/** Dev-only stand-in for the payment provider's hosted checkout page. */
export default async function FakeCheckoutPage({ searchParams }: Props) {
  if (config.paymentProvider !== "fake") notFound();
  const { ref } = await searchParams;
  const checkout = ref ? db.select().from(checkouts).where(eq(checkouts.id, ref)).get() : undefined;
  if (!checkout) notFound();

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-600">Fake checkout · dev only</p>
        <h1 className="text-2xl font-bold">Pay {formatMoney(checkout.amountCents, checkout.currency, "en")}</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">{checkout.email}</p>
        <form action="/api/payments/fake/pay" method="post">
          <input type="hidden" name="ref" value={checkout.id} />
          <button className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700">
            Simulate successful payment
          </button>
        </form>
        <a href={quizCancelUrl()} className="mt-4 block text-center text-sm text-slate-500 underline">
          Cancel and return to the quiz
        </a>
      </div>
    </main>
  );
}
````

### src/app/globals.css

````css
@import "tailwindcss";

/* Brand tokens, copied from the landing page (iq-landing-site/assets/css/styles.css) */
:root {
  --iq-bg: #f7f9fd;
  --iq-surface: #ffffff;
  --iq-surface-2: #eef3fb;
  --iq-surface-3: #e6edf8;
  --iq-text: #101827;
  --iq-muted: #5e6b7d;
  --iq-muted-2: #7a8797;
  --iq-line: rgba(20, 30, 48, 0.12);
  --iq-primary: #315cff;
  --iq-primary-2: #7c3dff;
  --iq-primary-soft: rgba(49, 92, 255, 0.12);
  --iq-accent: #13b8a6;
  --iq-danger: #e5484d;
  --iq-shadow: 0 24px 80px rgba(16, 24, 39, 0.12);
  --iq-shadow-soft: 0 14px 40px rgba(16, 24, 39, 0.08);
}

/* Exposes the tokens as Tailwind classes: text-muted, bg-surface, border-line, text-brand, shadow-soft… */
@theme inline {
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --color-canvas: var(--iq-bg);
  --color-surface: var(--iq-surface);
  --color-surface-2: var(--iq-surface-2);
  --color-surface-3: var(--iq-surface-3);
  --color-ink: var(--iq-text);
  --color-muted: var(--iq-muted);
  --color-muted-2: var(--iq-muted-2);
  --color-line: var(--iq-line);
  --color-brand: var(--iq-primary);
  --color-brand-2: var(--iq-primary-2);
  --color-brand-soft: var(--iq-primary-soft);
  --color-accent: var(--iq-accent);
  --color-danger: var(--iq-danger);
  --shadow-soft: var(--iq-shadow-soft);
  --shadow-lift: var(--iq-shadow);
}

@layer base {
  body {
    color: var(--iq-text);
    background:
      radial-gradient(circle at 10% 0%, rgba(49, 92, 255, 0.1), transparent 28rem),
      radial-gradient(circle at 90% 12%, rgba(124, 61, 255, 0.1), transparent 32rem),
      var(--iq-bg);
    background-attachment: fixed;
  }
  h1, h2, h3 {
    letter-spacing: -0.03em;
  }
}

@layer components {
  .site-header {
    position: sticky;
    top: 0;
    z-index: 40;
    border-bottom: 1px solid var(--iq-line);
    background: color-mix(in srgb, var(--iq-bg) 82%, transparent);
    backdrop-filter: blur(18px);
  }

  .brand-mark {
    width: 36px;
    height: 36px;
    display: inline-grid;
    place-items: center;
    border-radius: 12px;
    background:
      radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.9), transparent 18%),
      linear-gradient(135deg, var(--iq-primary), var(--iq-primary-2));
    color: #fff;
    font-size: 0.8rem;
    font-weight: 900;
    box-shadow: 0 12px 26px rgba(49, 92, 255, 0.32);
  }

  .nav-link {
    padding: 8px 12px;
    border-radius: 999px;
    color: var(--iq-muted);
    font-size: 0.925rem;
    font-weight: 650;
    white-space: nowrap;
    transition: background 160ms ease, color 160ms ease;
  }
  .nav-link:hover {
    background: var(--iq-surface-2);
    color: var(--iq-text);
  }
  .nav-link[aria-current="page"] {
    background: var(--iq-primary-soft);
    color: var(--iq-primary);
  }

  .card {
    border: 1px solid var(--iq-line);
    border-radius: 28px;
    background: var(--iq-surface);
    box-shadow: var(--iq-shadow-soft);
  }
  .card-glow {
    background:
      radial-gradient(circle at 15% 0%, rgba(49, 92, 255, 0.12), transparent 22rem),
      var(--iq-surface);
    box-shadow: var(--iq-shadow);
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 46px;
    padding: 0 1.25rem;
    border: 1px solid transparent;
    border-radius: 999px;
    font-size: 0.95rem;
    font-weight: 750;
    letter-spacing: -0.01em;
    white-space: nowrap;
    cursor: pointer;
    transition: transform 160ms ease, box-shadow 160ms ease, background 160ms ease;
  }
  .btn:hover {
    transform: translateY(-2px);
  }
  .btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }
  .btn-primary {
    color: #fff;
    background: linear-gradient(135deg, var(--iq-primary), var(--iq-primary-2));
    box-shadow: 0 16px 36px rgba(49, 92, 255, 0.25);
  }
  .btn-secondary {
    color: var(--iq-text);
    background: var(--iq-surface);
    border-color: var(--iq-line);
  }
  .btn-secondary:hover {
    box-shadow: var(--iq-shadow-soft);
  }
  .btn-ghost {
    color: var(--iq-text);
    background: var(--iq-surface-2);
  }
  .btn-sm {
    min-height: 38px;
    padding: 0 0.9rem;
    font-size: 0.875rem;
  }
  .btn-block {
    width: 100%;
  }

  .input {
    width: 100%;
    min-height: 48px;
    padding: 0 1rem;
    border: 1px solid var(--iq-line);
    border-radius: 14px;
    background: var(--iq-surface);
    color: var(--iq-text);
    outline: none;
    transition: border-color 160ms ease, box-shadow 160ms ease;
  }
  .input:focus {
    border-color: var(--iq-primary);
    box-shadow: 0 0 0 4px var(--iq-primary-soft);
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: 999px;
    color: var(--iq-primary);
    background: var(--iq-primary-soft);
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .eyebrow::before {
    content: "";
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: var(--iq-accent);
    box-shadow: 0 0 0 5px color-mix(in srgb, var(--iq-accent) 18%, transparent);
  }

  .notice {
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--iq-primary-soft);
    color: var(--iq-text);
    font-size: 0.9rem;
  }

  .icon-tile {
    width: 46px;
    height: 46px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 16px;
    color: var(--iq-primary);
    background: var(--iq-primary-soft);
  }

  .score-ring {
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 999px;
    background:
      radial-gradient(closest-side, var(--iq-surface) 80%, transparent 81%),
      conic-gradient(
        var(--iq-primary) 0%,
        var(--iq-primary-2) calc(var(--p) * 1%),
        var(--iq-surface-3) calc(var(--p) * 1%) 100%
      );
    box-shadow: inset 0 0 0 1px var(--iq-line), var(--iq-shadow-soft);
  }
  .score-ring strong {
    line-height: 1;
    font-weight: 850;
    letter-spacing: -0.06em;
  }

  .track {
    height: 10px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--iq-surface-3);
  }
  .fill {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--iq-primary), var(--iq-accent));
    transform-origin: left;
    animation: iq-grow 700ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }

  .iq-fade {
    animation: iq-fade 200ms ease-out both;
  }
  .iq-pop {
    animation: iq-pop 260ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
}

@keyframes iq-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes iq-pop {
  from { opacity: 0; transform: translateY(12px) scale(0.97); }
  to { opacity: 1; transform: none; }
}
@keyframes iq-grow {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
@media (prefers-reduced-motion: reduce) {
  .iq-fade, .iq-pop, .fill { animation: none; }
}
````

### src/app/inactive/page.tsx

````tsx
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { requireUser } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { getLatestSubscription, hasAccess } from "@/lib/queries";

export default async function InactivePage() {
  const user = await requireUser();
  const sub = getLatestSubscription(user.id);
  if (sub && hasAccess(sub)) redirect("/dashboard");

  const t = await getTranslations("inactive");
  const tc = await getTranslations("common");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Logo />
      <div className="card mt-8 w-full max-w-md p-8 text-center">
        <h1 className="text-xl font-extrabold">{t("title")}</h1>
        <p className="mt-3 text-muted">{t("body", { email: config.supportEmail })}</p>
        <form action="/api/auth/logout" method="post" className="mt-6">
          <button className="btn btn-secondary btn-sm">{tc("logout")}</button>
        </form>
      </div>
    </main>
  );
}
````

### src/app/layout.tsx

````tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "IQBrisk",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale} className={inter.variable}>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) inject attributes into <body> */}
      <body suppressHydrationWarning className="min-h-screen font-sans text-ink antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
````

### src/app/login/actions.ts

````ts
"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sendLoginEmail } from "@/lib/email";

export async function requestLoginLink(formData: FormData) {
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  if (email.success) {
    const user = db.select().from(users).where(eq(users.email, email.data)).get();
    if (user) {
      try {
        await sendLoginEmail(user);
      } catch (err) {
        console.error("[login] email failed", err);
      }
    }
  }
  // Same response whether or not the account exists (no email enumeration)
  redirect("/login?sent=1");
}
````

### src/app/login/page.tsx

````tsx
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { getCurrentUser } from "@/lib/auth/session";
import { requestLoginLink } from "./actions";

type Props = { searchParams: Promise<{ sent?: string; error?: string; pending?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  if (await getCurrentUser()) redirect("/dashboard");
  const sp = await searchParams;
  const t = await getTranslations("login");
  const notice = sp.sent ? t("sent") : sp.pending ? t("pending") : sp.error ? t("expired") : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Logo />
      <div className="card card-glow mt-8 w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
        {notice && <p className="notice mt-5">{notice}</p>}
        <form action={requestLoginLink} className="mt-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-semibold">
              {t("emailLabel")}
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="input" />
          </div>
          <button className="btn btn-primary btn-block">{t("submit")}</button>
        </form>
      </div>
    </main>
  );
}
````

### src/app/page.tsx

````tsx
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/dashboard");
}
````

### src/components/Avatar.tsx

````tsx
import { AVATARS } from "@/lib/avatars";

const SHAPES: Record<string, React.ReactNode> = {
  circle: <circle cx="20" cy="20" r="9" />,
  square: <rect x="11" y="11" width="18" height="18" rx="3" />,
  triangle: <polygon points="20,10 30,29 10,29" />,
  diamond: <polygon points="20,9 31,20 20,31 9,20" />,
  hexagon: <polygon points="20,9 29.5,14.5 29.5,25.5 20,31 10.5,25.5 10.5,14.5" />,
  star: <polygon points="20,9 23,17 31,17 24.5,22 27,30 20,25 13,30 15.5,22 9,17 17,17" />,
};

export function Avatar({ id, size = 40 }: { id: string; size?: number }) {
  const avatar = AVATARS.find((a) => a.id === id) ?? AVATARS[0];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0 rounded-full">
      <rect width="40" height="40" rx="20" fill={avatar.bg} />
      <g fill="#ffffff" fillOpacity="0.92">
        {SHAPES[avatar.shape]}
      </g>
    </svg>
  );
}
````

### src/components/DomainBars.tsx

````tsx
import { getTranslations } from "next-intl/server";
import { DOMAINS, type DomainScores } from "@/lib/types";

export async function DomainBars({ scores }: { scores: DomainScores }) {
  const t = await getTranslations("domains");
  return (
    <ul className="space-y-5">
      {DOMAINS.map((d) => (
        <li key={d}>
          <div className="mb-2 flex items-baseline justify-between text-sm font-semibold">
            <span>{t(d)}</span>
            <span className="tabular-nums text-muted">{scores[d]}</span>
          </div>
          <div className="track">
            <div className="fill" style={{ width: `${scores[d]}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
````

### src/components/Logo.tsx

````tsx
import Link from "next/link";

export function Logo({ href }: { href?: string }) {
  const className = "inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-ink";
  const content = (
    <>
      <span className="brand-mark">IQ</span>
      <span>IQBrisk</span>
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <span className={className}>{content}</span>
  );
}
````

### src/components/NavLinks.tsx

````tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string };

export function NavLinks({ items, className = "" }: { items: Item[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className="nav-link">
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
````

### src/components/ResultModal.tsx

````tsx
"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { markResultSeen } from "@/app/(platform)/dashboard/actions";
import { ScoreRing } from "./ScoreRing";

type Props = {
  iq: number;
  percentile: number;
  shareUrl: string;
  certificateUrl: string;
  openOnLoad: boolean;
  triggerLabel: string;
};

export function ResultModal({ iq, percentile, shareUrl, certificateUrl, openOnLoad, triggerLabel }: Props) {
  const t = useTranslations("result");
  const router = useRouter();
  const [open, setOpen] = useState(openOnLoad);
  const [copied, setCopied] = useState(false);

  function close() {
    setOpen(false);
    void markResultSeen();
    router.replace("/dashboard", { scroll: false });
  }

  async function share() {
    const text = t("shareText", { iq });
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "IQBrisk", text, url: shareUrl });
      } catch {
        /* user closed the share sheet */
      }
      return;
    }
    await navigator.clipboard.writeText(`${text} ${shareUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost">
        {triggerLabel}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={close}
          className="iq-fade fixed inset-0 z-50 flex items-center justify-center bg-[#101827]/55 p-4 backdrop-blur-sm"
        >
          <div onClick={(e) => e.stopPropagation()} className="iq-pop card card-glow w-full max-w-md p-8 text-center">
            <span className="eyebrow">{t("title")}</span>
            <p className="mt-5 text-sm font-semibold text-muted">{t("subtitle")}</p>
            <div className="mt-4 flex justify-center">
              <ScoreRing value={iq} fill={percentile} size={184} />
            </div>
            <p className="mt-5 font-semibold">{t("percentile", { percentile })}</p>
            <div className="mt-8 grid gap-3">
              <a href={certificateUrl} className="btn btn-primary btn-block">
                {t("download")}
              </a>
              <button type="button" onClick={share} className="btn btn-secondary btn-block">
                {copied ? t("copied") : t("share")}
              </button>
            </div>
            <button type="button" onClick={close} className="mt-5 text-sm font-semibold text-muted hover:text-ink">
              {t("close")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
````

### src/components/ScoreRing.tsx

````tsx
import type { CSSProperties } from "react";

/** Circular score badge. `fill` (0–100) sets how much of the ring is colored; we pass the percentile. */
export function ScoreRing({ value, fill, size = 168 }: { value: number; fill: number; size?: number }) {
  const style = { "--p": Math.max(0, Math.min(100, fill)), width: size, height: size } as CSSProperties;
  return (
    <div className="score-ring" style={style}>
      <strong style={{ fontSize: Math.round(size * 0.3) }}>{value}</strong>
    </div>
  );
}
````

### src/db/index.ts

````ts
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

const file = process.env.DATABASE_PATH ?? "./data/app.db";

function open() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  return drizzle(sqlite, { schema });
}

// Reuse one connection across hot reloads in dev
const globalForDb = globalThis as unknown as { __db?: ReturnType<typeof open> };
export const db = globalForDb.__db ?? open();
if (process.env.NODE_ENV !== "production") globalForDb.__db = db;
````

### src/db/queries.ts

````ts
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { quizAttempts, subscriptions, type Subscription } from "@/db/schema";

export function getLatestSubscription(userId: string) {
  return db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(1)
    .get();
}

export function hasAccess(sub: Subscription) {
  return ["trialing", "active", "canceling"].includes(sub.status) && sub.currentPeriodEnd.getTime() > Date.now();
}

export function getLatestAttempt(userId: string) {
  return db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.userId, userId))
    .orderBy(desc(quizAttempts.createdAt))
    .limit(1)
    .get();
}
````

### src/db/schema.ts

````ts
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Answer, DomainScores } from "../lib/types";

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  username: text("username").notNull(),
  avatar: text("avatar").notNull().default("a01"),
  locale: text("locale").notNull().default("en"),
  tokenVersion: integer("token_version").notNull().default(1),
  resultSeenAt: integer("result_seen_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export const quizAttempts = sqliteTable(
  "quiz_attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id),
    quizVersion: text("quiz_version").notNull(),
    answers: text("answers", { mode: "json" }).$type<Answer[]>().notNull(),
    iqScore: integer("iq_score").notNull(),
    percentile: integer("percentile").notNull(),
    domainScores: text("domain_scores", { mode: "json" }).$type<DomainScores>().notNull(),
    utm: text("utm", { mode: "json" }).$type<Record<string, string>>(),
    startedAt: integer("started_at", { mode: "timestamp_ms" }),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [index("quiz_attempts_user_idx").on(t.userId)],
);

export const checkouts = sqliteTable("checkouts", {
  id: text("id").primaryKey(),
  attemptId: text("attempt_id").notNull().references(() => quizAttempts.id),
  email: text("email").notNull(),
  locale: text("locale").notNull(),
  provider: text("provider").notNull(),
  providerRef: text("provider_ref"),
  status: text("status", { enum: ["pending", "paid", "fulfilled"] }).notNull().default("pending"),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull(),
  userId: text("user_id").references(() => users.id),
  consentAt: integer("consent_at", { mode: "timestamp_ms" }).notNull(),
  withdrawalWaiverAt: integer("withdrawal_waiver_at", { mode: "timestamp_ms" }),
  fulfilledAt: integer("fulfilled_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export const subscriptions = sqliteTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    checkoutId: text("checkout_id").references(() => checkouts.id),
    provider: text("provider").notNull(),
    providerCustomerId: text("provider_customer_id"),
    providerSubscriptionId: text("provider_subscription_id"),
    status: text("status", { enum: ["trialing", "active", "canceling", "canceled", "past_due"] }).notNull(),
    currentPeriodEnd: integer("current_period_end", { mode: "timestamp_ms" }).notNull(),
    canceledAt: integer("canceled_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [index("subscriptions_user_idx").on(t.userId)],
);

export const cancellations = sqliteTable("cancellations", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  subscriptionId: text("subscription_id").notNull().references(() => subscriptions.id),
  reason: text("reason").notNull(),
  suggestion: text("suggestion"),
  offerShown: integer("offer_shown", { mode: "boolean" }).notNull().default(false),
  offerAccepted: integer("offer_accepted", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const webhookEvents = sqliteTable("webhook_events", {
  id: text("id").primaryKey(), // the provider's event id → prevents double processing
  provider: text("provider").notNull(),
  type: text("type").notNull(),
  payload: text("payload", { mode: "json" }).notNull(),
  processedAt: integer("processed_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export type User = typeof users.$inferSelect;
export type QuizAttempt = typeof quizAttempts.$inferSelect;
export type Checkout = typeof checkouts.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
````

### src/i18n/locales.ts

````ts
export const LOCALES = ["en", "de", "fr", "es", "it"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** "de-DE" → "de". Returns null for unsupported languages. */
export function normalizeLocale(input?: string | null): Locale | null {
  if (!input) return null;
  const base = input.trim().toLowerCase().split(/[-_]/)[0];
  return (LOCALES as readonly string[]).includes(base) ? (base as Locale) : null;
}

/** Best supported language from an Accept-Language header. */
export function localeFromAcceptLanguage(header?: string | null): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag, q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const locale = normalizeLocale(tag);
    if (locale) return locale;
  }
  return null;
}
````

### src/i18n/messages.ts

````ts
import type { Locale } from "./locales";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Messages = Record<string, any>;

/**
 * Loads and merges every translation file for a locale.
 * Each phase adds a folder under /messages; add one import line here when it does.
 */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const files = await Promise.all([
    import(`../../messages/${locale}.json`),
    import(`../../messages/account/${locale}.json`),
    import(`../../messages/cancel/${locale}.json`),
  ]);
  return Object.assign({}, ...files.map((f) => f.default));
}
````

### src/i18n/request.ts

````ts
import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, localeFromAcceptLanguage, normalizeLocale } from "./locales";
import { loadMessages } from "./messages";

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const locale =
    normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value) ??
    localeFromAcceptLanguage(headerStore.get("accept-language")) ??
    DEFAULT_LOCALE;

  return { locale, timeZone: "UTC", messages: await loadMessages(locale) };
});
````

### src/lib/auth/session.ts

````ts
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { LOCALE_COOKIE } from "@/i18n/locales";
import { config } from "@/lib/config";
import { getLatestSubscription, hasAccess } from "@/lib/queries";
import { signToken, verifyToken } from "./tokens";

export const SESSION_COOKIE = "iqb_session";

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: config.auth.sessionMaxAgeSeconds,
};

/** Attach a session cookie + the user's language cookie to a redirect response. */
export async function attachSession(res: NextResponse, user: User) {
  const token = await signToken(user.id, user.tokenVersion, "session", config.auth.sessionTtl);
  res.cookies.set(SESSION_COOKIE, token, cookieBase);
  res.cookies.set(LOCALE_COOKIE, user.locale, { ...cookieBase, httpOnly: false });
  return res;
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const claims = await verifyToken(token, "session");
  if (!claims) return null;
  const user = db.select().from(users).where(eq(users.id, claims.userId)).get();
  if (!user || user.tokenVersion !== claims.tokenVersion) return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Logged in AND has an active/trialing/canceling-but-not-expired subscription. */
export async function requireMember() {
  const user = await requireUser();
  const subscription = getLatestSubscription(user.id);
  if (!subscription || !hasAccess(subscription)) redirect("/inactive");
  return { user, subscription };
}
````

### src/lib/auth/tokens.ts

````ts
import { jwtVerify, SignJWT } from "jose";

export type TokenPurpose = "session" | "login";

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET is missing or shorter than 32 characters");
  return new TextEncoder().encode(secret);
}

export async function signToken(userId: string, tokenVersion: number, purpose: TokenPurpose, expiresIn: string) {
  return new SignJWT({ tv: tokenVersion, p: purpose })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey());
}

export async function verifyToken(token: string, purpose: TokenPurpose) {
  const key = secretKey();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (payload.p !== purpose || !payload.sub || typeof payload.tv !== "number") return null;
    return { userId: payload.sub, tokenVersion: payload.tv };
  } catch {
    return null;
  }
}
````

### src/lib/avatars.ts

````ts
export const AVATARS = [
  { id: "a01", bg: "#4f46e5", shape: "circle" },
  { id: "a02", bg: "#0891b2", shape: "square" },
  { id: "a03", bg: "#059669", shape: "triangle" },
  { id: "a04", bg: "#d97706", shape: "diamond" },
  { id: "a05", bg: "#dc2626", shape: "hexagon" },
  { id: "a06", bg: "#7c3aed", shape: "star" },
  { id: "a07", bg: "#0f766e", shape: "circle" },
  { id: "a08", bg: "#be185d", shape: "square" },
  { id: "a09", bg: "#2563eb", shape: "triangle" },
  { id: "a10", bg: "#65a30d", shape: "diamond" },
  { id: "a11", bg: "#9333ea", shape: "hexagon" },
  { id: "a12", bg: "#334155", shape: "star" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export function isAvatarId(value: string): value is AvatarId {
  return AVATARS.some((a) => a.id === value);
}

export function defaultAvatarFor(email: string): AvatarId {
  let hash = 0;
  for (const ch of email) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATARS[hash % AVATARS.length].id;
}

export function defaultUsernameFor(email: string) {
  const local = email.split("@")[0].replace(/[^a-zA-Z0-9._-]/g, "");
  return (local || "member").slice(0, 24);
}
````

### src/lib/cancel.ts

````ts
// Shared by server and browser code: keep this file free of server-only imports.
export const CANCEL_REASONS = ["too_expensive", "only_result", "not_useful", "no_time", "technical", "other"] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];
````

### src/lib/config.ts

````ts
export const config = {
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  quizUrl: process.env.QUIZ_URL ?? "http://localhost:3000/dev-quiz.html",
  quizOrigins: (process.env.QUIZ_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@iqbrisk.com",
  emailFrom: process.env.EMAIL_FROM ?? "IQBrisk <hello@iqbrisk.com>",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  paymentProvider: process.env.PAYMENT_PROVIDER ?? "fake",
  pricing: {
    currency: "USD",
    trialCents: 99,
    monthlyCents: 3999,
    trialDays: Number(process.env.TRIAL_DAYS ?? 7),
  },
  auth: {
    sessionTtl: "30d",
    welcomeLinkTtl: "30d",
    loginLinkTtl: "1h",
    sessionMaxAgeSeconds: 60 * 60 * 24 * 30,
    handoffWindowMs: 60 * 60 * 1000, // quiz → platform auto-login works for 1h after payment
  },
  /** Counter-offer in the cancel flow. Off unless CANCEL_OFFER_PERCENT is set. */
  cancelOffer: process.env.CANCEL_OFFER_PERCENT
    ? {
        percentOff: Number(process.env.CANCEL_OFFER_PERCENT),
        months: Number(process.env.CANCEL_OFFER_MONTHS ?? 1),
      }
    : null,
};

export function appUrl(path = "/") {
  return new URL(path, config.appUrl).toString();
}

export function quizCancelUrl() {
  const url = new URL(config.quizUrl);
  url.searchParams.set("checkout", "cancelled");
  return url.toString();
}
````

### src/lib/cors.ts

````ts
import { config } from "./config";

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && config.quizOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

export function preflight(req: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}

export function jsonResponse(req: Request, body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders(req) });
}

export function jsonError(req: Request, status: number, code: string, message: string) {
  return jsonResponse(req, { error: { code, message } }, status);
}
````

### src/lib/email.ts

````ts
import { createTranslator } from "next-intl";
import type { Checkout, QuizAttempt, User } from "@/db/schema";
import { DEFAULT_LOCALE, normalizeLocale } from "@/i18n/locales";
import { loadMessages } from "@/i18n/messages";
import { signToken } from "@/lib/auth/tokens";
import { appUrl, config } from "@/lib/config";
import { formatDate, formatMoney } from "@/lib/format";

const BRAND = "#315cff";

async function translator(userLocale: string) {
  const locale = normalizeLocale(userLocale) ?? DEFAULT_LOCALE;
  const t = createTranslator({ locale, messages: await loadMessages(locale) });
  return { locale, t };
}

function formatDateTime(date: Date, locale: string) {
  const formatted = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(date);
  return `${formatted} UTC`;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(content: string, footer: string) {
  return `<!doctype html><html><body style="margin:0;background:#f7f9fd;font-family:Inter,Arial,Helvetica,sans-serif;color:#101827">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6edf8;border-radius:20px">
<tr><td style="padding:32px;font-size:15px;line-height:1.6">
<div style="font-size:20px;font-weight:800;color:${BRAND};margin-bottom:24px">IQBrisk</div>
${content}
</td></tr></table>
<p style="font-size:12px;color:#7a8797;margin-top:16px">${footer}</p>
</td></tr></table></body></html>`;
}

function button(href: string, label: string) {
  return `<p style="margin:28px 0"><a href="${esc(href)}" style="background:${BRAND};color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;
}

function table(rows: [string, string][]) {
  const tr = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e6edf8;color:#5e6b7d">${esc(k)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #e6edf8;font-weight:bold">${esc(v)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:16px 0">${tr}</table>`;
}

const small = (s: string) => `<p style="font-size:13px;color:#5e6b7d">${esc(s)}</p>`;

async function sendEmail(to: string, subject: string, html: string, text: string) {
  if (!config.resendApiKey) {
    console.log(`\n──── [email:dev] ────\nTo: ${to}\nSubject: ${subject}\n\n${text}\n─────────────────────\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: config.emailFrom, to: [to], subject, html, text }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}

export async function sendReceiptEmail(user: User, checkout: Checkout, renewalDate: Date) {
  const { locale, t } = await translator(user.locale);
  const amount = formatMoney(checkout.amountCents, checkout.currency, locale);
  const price = formatMoney(config.pricing.monthlyCents, config.pricing.currency, locale);
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const renewal = t("email.receipt.renewal", { price, date: formatDate(renewalDate, locale) });
  const rows: [string, string][] = [
    [t("email.receipt.item", { days: config.pricing.trialDays }), amount],
    [t("email.receipt.amount"), amount],
    [t("email.receipt.date"), formatDate(new Date(), locale)],
    [t("email.receipt.order"), checkout.id],
  ];

  const html = layout(`<p>${esc(greeting)}</p><p>${esc(t("email.receipt.intro"))}</p>${table(rows)}${small(renewal)}`, esc(footer));
  const text = [greeting, "", t("email.receipt.intro"), ...rows.map(([k, v]) => `${k}: ${v}`), "", renewal, "", footer].join("\n");
  await sendEmail(user.email, t("email.receipt.subject"), html, text);
}

export async function sendWelcomeEmail(user: User, attempt: QuizAttempt) {
  const { t } = await translator(user.locale);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.welcomeLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const greeting = t("email.greeting", { name: user.username });
  const note = t("email.welcome.linkNote", { url: appUrl("/login") });
  const footer = t("email.footer", { email: config.supportEmail });

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(t("email.welcome.intro"))}</p>
<div style="font-size:56px;font-weight:800;color:${BRAND};margin:8px 0 16px">${attempt.iqScore}</div>
<p>${esc(t("email.welcome.body"))}</p>${button(link, t("email.welcome.cta"))}${small(note)}`,
    esc(footer),
  );
  const text = [greeting, "", t("email.welcome.intro"), String(attempt.iqScore), "", t("email.welcome.body"), "", `${t("email.welcome.cta")}: ${link}`, "", note, "", footer].join("\n");
  await sendEmail(user.email, t("email.welcome.subject"), html, text);
}

export async function sendLoginEmail(user: User) {
  const { t } = await translator(user.locale);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.loginLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const footer = t("email.footer", { email: config.supportEmail });

  const html = layout(`<p>${esc(t("email.login.intro"))}</p>${button(link, t("email.login.cta"))}${small(t("email.login.ignore"))}`, esc(footer));
  const text = [t("email.login.intro"), "", link, "", t("email.login.ignore"), "", footer].join("\n");
  await sendEmail(user.email, t("email.login.subject"), html, text);
}

export async function sendCancellationEmail(user: User, info: { accessUntil: Date; canceledAt: Date; reference: string }) {
  const { locale, t } = await translator(user.locale);
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const access = t("cancel.email.access", { date: formatDate(info.accessUntil, locale) });
  const changedMind = t("cancel.email.changedMind", { email: config.supportEmail });
  const rows: [string, string][] = [
    [t("cancel.email.date"), formatDateTime(info.canceledAt, locale)],
    [t("cancel.email.reference"), info.reference.slice(0, 8).toUpperCase()],
  ];

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(t("cancel.email.intro"))}</p><p>${esc(access)}</p>${table(rows)}${small(changedMind)}`,
    esc(footer),
  );
  const text = [greeting, "", t("cancel.email.intro"), access, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", changedMind, "", footer].join("\n");
  await sendEmail(user.email, t("cancel.email.subject"), html, text);
}
````

### src/lib/format.ts

````ts
export function formatMoney(cents: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

export function formatDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}
````

### src/lib/fulfillment.ts

````ts
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { checkouts, quizAttempts, subscriptions, users } from "@/db/schema";
import { defaultAvatarFor, defaultUsernameFor } from "@/lib/avatars";
import { sendReceiptEmail, sendWelcomeEmail } from "@/lib/email";
import { getPaymentProvider } from "@/lib/payments";

export type FulfillResult = { status: "not_found" } | { status: "unpaid" } | { status: "ok"; userId: string };

/**
 * Turns a paid checkout into: user + subscription + linked quiz attempt + 2 emails.
 * Idempotent: the webhook and the handoff redirect can both call it safely.
 */
export async function fulfillCheckout(checkoutId: string): Promise<FulfillResult> {
  const checkout = db.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get();
  if (!checkout) return { status: "not_found" };
  if (checkout.status === "fulfilled" && checkout.userId) return { status: "ok", userId: checkout.userId };

  const payment = await getPaymentProvider().verifyCheckout(checkout);
  if (!payment.paid) return { status: "unpaid" };
  const { customerId, subscriptionId, status, currentPeriodEnd } = payment;

  // better-sqlite3 transactions are synchronous: no `await` inside
  const outcome = db.transaction((tx) => {
    const fresh = tx.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get()!;
    if (fresh.status === "fulfilled" && fresh.userId) return { userId: fresh.userId, isNew: false };

    let user = tx.select().from(users).where(eq(users.email, fresh.email)).get();
    if (!user) {
      user = tx
        .insert(users)
        .values({
          id: crypto.randomUUID(),
          email: fresh.email,
          username: defaultUsernameFor(fresh.email),
          avatar: defaultAvatarFor(fresh.email),
          locale: fresh.locale,
        })
        .returning()
        .get();
    } else {
      // returning customer: show the result pop-up for the new attempt
      tx.update(users).set({ resultSeenAt: null }).where(eq(users.id, user.id)).run();
    }

    tx.insert(subscriptions)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        checkoutId: fresh.id,
        provider: fresh.provider,
        providerCustomerId: customerId,
        providerSubscriptionId: subscriptionId,
        status,
        currentPeriodEnd,
      })
      .run();
    tx.update(quizAttempts).set({ userId: user.id }).where(eq(quizAttempts.id, fresh.attemptId)).run();
    tx.update(checkouts)
      .set({ status: "fulfilled", userId: user.id, fulfilledAt: new Date() })
      .where(eq(checkouts.id, fresh.id))
      .run();

    return { userId: user.id, isNew: true };
  });

  if (outcome.isNew) {
    const user = db.select().from(users).where(eq(users.id, outcome.userId)).get()!;
    const attempt = db.select().from(quizAttempts).where(eq(quizAttempts.id, checkout.attemptId)).get()!;
    try {
      await sendReceiptEmail(user, checkout, currentPeriodEnd);
      await sendWelcomeEmail(user, attempt);
    } catch (err) {
      console.error("[fulfillment] email failed", err);
    }
  }

  return { status: "ok", userId: outcome.userId };
}
````

### src/lib/payments/fake.ts

````ts
import { appUrl, config } from "@/lib/config";
import type { PaymentProvider } from "./index";

/** Development-only: shows a local fake checkout page instead of a real payment form. */
export const fakeProvider: PaymentProvider = {
  name: "fake",

  async createCheckout({ checkout }) {
    return { url: appUrl(`/fake-checkout?ref=${checkout.id}`), providerRef: `fake_${checkout.id}` };
  },

  async verifyCheckout(checkout) {
    if (checkout.status === "pending") return { paid: false };
    return {
      paid: true,
      customerId: `fake_cus_${checkout.id}`,
      subscriptionId: `fake_sub_${checkout.id}`,
      status: "trialing",
      currentPeriodEnd: new Date(Date.now() + config.pricing.trialDays * 86_400_000),
    };
  },

  async cancelAtPeriodEnd(subscriptionId) {
    console.log(`[fake-payments] cancel at period end: ${subscriptionId}`);
  },

  async applyRetentionOffer(subscriptionId, offer) {
    console.log(`[fake-payments] offer on ${subscriptionId}: ${offer.percentOff}% off for ${offer.months} month(s)`);
  },
};
````

### src/lib/payments/index.ts

````ts
import type { Checkout } from "@/db/schema";
import { config } from "@/lib/config";
import { fakeProvider } from "./fake";

export type VerifiedPayment =
  | { paid: false }
  | {
      paid: true;
      customerId: string | null;
      subscriptionId: string | null;
      status: "trialing" | "active";
      currentPeriodEnd: Date;
    };

export type RetentionOffer = { percentOff: number; months: number };

export interface PaymentProvider {
  name: string;
  createCheckout(input: { checkout: Checkout; successUrl: string; cancelUrl: string }): Promise<{ url: string; providerRef?: string }>;
  verifyCheckout(checkout: Checkout): Promise<VerifiedPayment>;
  cancelAtPeriodEnd(providerSubscriptionId: string): Promise<void>;
  applyRetentionOffer(providerSubscriptionId: string, offer: RetentionOffer): Promise<void>;
  // Added together with the real provider: parseWebhook(req: Request)
}

export function getPaymentProvider(): PaymentProvider {
  switch (config.paymentProvider) {
    case "fake":
      return fakeProvider;
    default:
      throw new Error(`Unknown PAYMENT_PROVIDER "${config.paymentProvider}"`);
  }
}
````

### src/lib/queries.ts

````ts
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { quizAttempts, subscriptions, type Subscription } from "@/db/schema";

export function getLatestSubscription(userId: string) {
  return db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(1)
    .get();
}

export function hasAccess(sub: Subscription) {
  return ["trialing", "active", "canceling"].includes(sub.status) && sub.currentPeriodEnd.getTime() > Date.now();
}

export function getLatestAttempt(userId: string) {
  return db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.userId, userId))
    .orderBy(desc(quizAttempts.createdAt))
    .limit(1)
    .get();
}
````

### src/lib/retention.ts

````ts
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cancellations } from "@/db/schema";
import { config } from "@/lib/config";

/** The counter-offer this user may see (null = skip the offer step). One accepted offer per user, ever. */
export function availableOffer(userId: string) {
  if (!config.cancelOffer) return null;
  const used = db
    .select({ id: cancellations.id })
    .from(cancellations)
    .where(and(eq(cancellations.userId, userId), eq(cancellations.offerAccepted, true)))
    .get();
  return used ? null : config.cancelOffer;
}
````

### src/lib/scoring.ts

````ts
import answerKeyJson from "../../content/answer-key.json";
import { DOMAINS, type Answer, type Domain, type DomainScores } from "./types";

type AnswerKey = Record<string, { correct: string; domain: Domain }>;
const ANSWER_KEY = answerKeyJson as unknown as AnswerKey;

export type ScoreResult = { iq: number; percentile: number; domains: DomainScores };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function normalCdf(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

function median(values: number[]) {
  if (values.length === 0) return 25_000;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * PLACEHOLDER SCORING – replace this function once the real method is decided.
 * accuracy (+/- small speed bonus) → z-score → IQ 70–145, mean 100, SD 15.
 * Domain scores are shown on a 35–99 scale.
 */
export function scoreAttempt(answers: Answer[], key: AnswerKey = ANSWER_KEY): ScoreResult {
  const questionIds = Object.keys(key);
  if (questionIds.length === 0) throw new Error("content/answer-key.json is empty");

  const given = new Map(answers.map((a) => [a.questionId, a.answerId]));
  const perDomain = Object.fromEntries(DOMAINS.map((d) => [d, { total: 0, correct: 0 }])) as Record<
    Domain,
    { total: number; correct: number }
  >;

  let correct = 0;
  for (const id of questionIds) {
    const { correct: right, domain } = key[id];
    const bucket = perDomain[domain];
    if (!bucket) continue;
    bucket.total++;
    if (given.get(id) === right) {
      bucket.correct++;
      correct++;
    }
  }

  const accuracy = correct / questionIds.length;
  const medianSec = median(answers.map((a) => a.timeMs)) / 1000;
  const speedBonus = clamp((25 - medianSec) / 300, -0.05, 0.05); // ≤10s/answer: +5%, ≥40s: −5%

  const z = (clamp(accuracy + speedBonus, 0, 1) - 0.5) / 0.2;
  const iq = Math.round(clamp(100 + 15 * z, 70, 145));
  const percentile = Math.round(clamp(normalCdf((iq - 100) / 15) * 100, 1, 99));

  const domains = {} as DomainScores;
  for (const d of DOMAINS) {
    const { total, correct: c } = perDomain[d];
    let acc = total > 0 ? c / total : accuracy;
    if (d === "speed" && total === 0) acc = clamp(accuracy + speedBonus * 4, 0, 1);
    domains[d] = Math.round(35 + 64 * acc);
  }

  return { iq, percentile, domains };
}
````

### src/lib/types.ts

````ts
export const DOMAINS = ["reasoning", "memory", "attention", "speed", "flexibility"] as const;
export type Domain = (typeof DOMAINS)[number];
export type DomainScores = Record<Domain, number>;
export type Answer = { questionId: string; answerId: string; timeMs: number };
````

### tsconfig.json

````json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
````
