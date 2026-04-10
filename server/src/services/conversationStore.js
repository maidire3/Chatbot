import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDirectory = path.resolve(__dirname, "../../data");
const storePath = path.join(dataDirectory, "conversations.json");

async function ensureStore() {
  await fs.mkdir(dataDirectory, { recursive: true });

  try {
    await fs.access(storePath);
  } catch {
    await fs.writeFile(storePath, JSON.stringify({}, null, 2), "utf8");
  }
}

async function readStore() {
  await ensureStore();
  const raw = await fs.readFile(storePath, "utf8");
  return JSON.parse(raw || "{}");
}

async function writeStore(store) {
  await fs.writeFile(storePath, JSON.stringify(store, null, 2), "utf8");
}

export async function getConversationHistory(conversationId) {
  const store = await readStore();
  return store[conversationId] ?? [];
}

export async function appendConversationMessage(conversationId, message) {
  const store = await readStore();
  const history = store[conversationId] ?? [];

  history.push({
    ...message,
    createdAt: new Date().toISOString()
  });

  store[conversationId] = history.slice(-12);
  await writeStore(store);
}
