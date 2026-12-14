import path from "node:path";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

const hook = pathToFileURL(path.resolve("scripts/alias-hook.mjs")).href;
register(hook, hook);
