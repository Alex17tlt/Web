import { register } from "node:module";
import { pathToFileURL } from "node:url";

register("tsx/esm", pathToFileURL("./"));
register("./alias-hook.mjs", pathToFileURL("./"));
