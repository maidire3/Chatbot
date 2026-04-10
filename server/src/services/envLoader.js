import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootPath = path.resolve(__dirname, "../../..");
const serverRootPath = path.resolve(__dirname, "../..");
const envCandidates = [
  path.join(projectRootPath, ".env"),
  path.join(serverRootPath, ".env"),
  path.join(__dirname, ".env")
];

let envLoaded = false;
let fileEnv = {};
let loadedEnvPath = null;

export function ensureEnvLoaded() {
  if (envLoaded) {
    return;
  }

  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      const raw = fs.readFileSync(envPath, "utf8");
      const parsed = dotenv.parse(raw);

      fileEnv = {
        ...fileEnv,
        ...parsed
      };
      loadedEnvPath = loadedEnvPath || envPath;
      dotenv.config({ path: envPath, override: false });
    }
  }

  envLoaded = true;
}

export function getEnv(name) {
  ensureEnvLoaded();

  const processValue = process.env[name];
  if (typeof processValue === "string" && processValue.trim()) {
    return processValue.trim();
  }

  const fileValue = fileEnv[name];
  if (typeof fileValue === "string" && fileValue.trim()) {
    return fileValue.trim();
  }

  return "";
}

export function getEnvStatus() {
  ensureEnvLoaded();

  return {
    newsApiKeyConfigured: Boolean(getEnv("NEWS_API_KEY")),
    llmApiKeyConfigured: Boolean(getEnv("LLM_API_KEY")),
    envFileDetected: loadedEnvPath
  };
}
