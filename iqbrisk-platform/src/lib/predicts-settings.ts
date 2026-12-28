import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { predictsSettings } from "@/db/schema";
import { DEFAULT_PREDICTS_ASSUMPTIONS, type PredictsAssumptions } from "./predicts-metrics";

const SETTINGS_ID = "default";

export type SavedPredictsSettings = PredictsAssumptions & {
  updatedAt: string | null;
};

export function getPredictsSettings(): SavedPredictsSettings {
  try {
    const row = db.select().from(predictsSettings).where(eq(predictsSettings.id, SETTINGS_ID)).get();
    if (!row) {
      return {
        cardFeePct: DEFAULT_PREDICTS_ASSUMPTIONS.cardFeePct,
        retentionPct: { ...DEFAULT_PREDICTS_ASSUMPTIONS.retentionPct },
        updatedAt: null,
      };
    }
    return {
      cardFeePct: row.cardFeePct,
      retentionPct: {
        r2: row.r2Pct,
        r3: row.r3Pct,
        r4: row.r4Pct,
        r5: row.r5Pct,
        r6: row.r6Pct,
      },
      updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
    };
  } catch {
    return {
      cardFeePct: DEFAULT_PREDICTS_ASSUMPTIONS.cardFeePct,
      retentionPct: { ...DEFAULT_PREDICTS_ASSUMPTIONS.retentionPct },
      updatedAt: null,
    };
  }
}

export function savePredictsSettings(input: PredictsAssumptions): SavedPredictsSettings {
  const updatedAt = new Date();
  db.insert(predictsSettings)
    .values({
      id: SETTINGS_ID,
      cardFeePct: input.cardFeePct,
      r2Pct: input.retentionPct.r2,
      r3Pct: input.retentionPct.r3,
      r4Pct: input.retentionPct.r4,
      r5Pct: input.retentionPct.r5,
      r6Pct: input.retentionPct.r6,
      updatedAt,
    })
    .onConflictDoUpdate({
      target: predictsSettings.id,
      set: {
        cardFeePct: input.cardFeePct,
        r2Pct: input.retentionPct.r2,
        r3Pct: input.retentionPct.r3,
        r4Pct: input.retentionPct.r4,
        r5Pct: input.retentionPct.r5,
        r6Pct: input.retentionPct.r6,
        updatedAt,
      },
    })
    .run();

  return {
    cardFeePct: input.cardFeePct,
    retentionPct: { ...input.retentionPct },
    updatedAt: updatedAt.toISOString(),
  };
}
