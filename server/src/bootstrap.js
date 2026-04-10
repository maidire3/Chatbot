import { ensureEnvLoaded } from "./services/envLoader.js";

ensureEnvLoaded();

await import("./index.js");
