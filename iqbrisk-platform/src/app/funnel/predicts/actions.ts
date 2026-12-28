"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { syncMetaSpendRange } from "@/lib/ad-spend-store";
import { analyticsSecretOk, grantFunnelAccess, hasFunnelAccess } from "@/lib/funnel-access";
import { metaFunnelsForFlow } from "@/lib/predicts-report";
import { savePredictsSettings } from "@/lib/predicts-settings";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const SettingsSchema = z.object({
  cardFeePct: z.number().finite().min(0).max(30),
  retentionPct: z.object({
    r2: z.number().finite().min(0).max(100),
    r3: z.number().finite().min(0).max(100),
    r4: z.number().finite().min(0).max(100),
    r5: z.number().finite().min(0).max(100),
    r6: z.number().finite().min(0).max(100),
  }),
});

const SyncSchema = z.object({
  from: z.string().regex(DAY_RE),
  to: z.string().regex(DAY_RE),
  flow: z.enum(["all", "test", "quiz"]).default("all"),
});

export async function unlockPredicts(formData: FormData) {
  const given = String(formData.get("secret") ?? "");
  if (!analyticsSecretOk(given)) redirect("/funnel/predicts?error=1");
  await grantFunnelAccess();
  redirect("/funnel/predicts");
}

/** Persists shared /funnel/predicts assumptions so everyone sees the same plan % and card fee %. */
export async function updatePredictsSettings(input: unknown) {
  if (!(await hasFunnelAccess())) {
    return { ok: false as const, error: "Нет доступа" };
  }
  const parsed = SettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Проверьте значения: комиссия 0–30%, удержание 0–100%." };
  }
  try {
    const saved = savePredictsSettings(parsed.data);
    revalidatePath("/funnel/predicts");
    return { ok: true as const, settings: saved };
  } catch (err) {
    console.error("[predicts] failed to save settings", err);
    return { ok: false as const, error: "Не удалось сохранить настройки (проверьте миграцию таблицы predicts_settings)." };
  }
}

/** Forces a Meta Ads daily spend sync for the selected date range (chunked by <=90 days). */
export async function refreshPredictsSpend(input: unknown) {
  if (!(await hasFunnelAccess())) {
    return { ok: false as const, error: "Нет доступа" };
  }
  const parsed = SyncSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Неверный диапазон дат." };
  }
  const [from, to] = parsed.data.from <= parsed.data.to
    ? [parsed.data.from, parsed.data.to]
    : [parsed.data.to, parsed.data.from];

  try {
    const funnels = metaFunnelsForFlow(parsed.data.flow);
    const results = [];
    for (const funnel of funnels) {
      results.push(await syncMetaSpendRange(funnel, { from, to }, 12));
    }
    const totalSynced = results.reduce((sum, r) => sum + r.syncedDays, 0);
    revalidatePath("/funnel/predicts");
    return { ok: true as const, totalSynced, results };
  } catch (err) {
    console.error("[predicts] failed to sync Meta spend", err);
    return { ok: false as const, error: "Ошибка при обновлении спенда Meta." };
  }
}
