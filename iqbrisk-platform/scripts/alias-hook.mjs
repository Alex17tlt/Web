import { pathToFileURL } from "node:url";
import path from "node:path";

const src = pathToFileURL(path.resolve("src") + path.sep).href;

export async function resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
  const rel = specifier.slice(2);
  try {
    return await nextResolve(new URL(`${rel}.ts`, src).href, context);
  } catch {
    return nextResolve(new URL(`${rel}/index.ts`, src).href, context);
  }
}
