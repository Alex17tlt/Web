import { readFile } from "node:fs/promises";
import path from "node:path";

/** Same file for every buyer. Drop the colleague's PDF at this path. */
const PACK_PATH = path.join(process.cwd(), "assets", "brain-booster-pack.pdf");

export const PACK_FILENAME = "IQBrisk-Brain-Booster-Pack.pdf";

export async function readBrainBoosterPack(): Promise<Buffer | null> {
  try {
    return await readFile(PACK_PATH);
  } catch (err) {
    console.error("[pack] Brain Booster Pack file is not available yet", PACK_PATH, err);
    return null;
  }
}
