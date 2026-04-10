import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateNewsSummary } from "./services/chatbotService.js";
import { getEnv, getEnvStatus } from "./services/envLoader.js";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, "../../client/dist");
const port = Number(getEnv("PORT")) || 3001;
const clientOrigin = getEnv("CLIENT_URL") || "http://localhost:5173";

app.use(
  cors({
    origin: clientOrigin
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    env: getEnvStatus()
  });
});

app.post("/api/chat", async (req, res) => {
  const { conversationId, message, date } = req.body ?? {};

  if (!conversationId || !message || !date) {
    return res.status(400).json({
      error: "conversationId, message e date sono obbligatori."
    });
  }

  try {
    const result = await generateNewsSummary({
      conversationId,
      userMessage: message,
      date
    });

    return res.json(result);
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      error: error.message || "Errore interno del server."
    });
  }
});

app.use(express.static(clientDistPath));

app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    return next();
  }

  return res.sendFile(path.join(clientDistPath, "index.html"));
});

app.listen(port, () => {
  console.log(`Tongue server attivo su http://localhost:${port}`);
  console.log("Env status:", getEnvStatus());
});
