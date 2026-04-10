import { ensureEnvLoaded, getEnv } from "./envLoader.js";

const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function normalizeBaseUrl(baseUrl) {
  return (baseUrl || "https://api.llmapi.ai/v1").replace(/\/+$/, "");
}

function getModelCandidates() {
  const primaryModel = getEnv("LLM_MODEL") || "gpt-4o";
  const fallbackModels = (getEnv("LLM_FALLBACK_MODELS") || "")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);

  return [primaryModel, ...fallbackModels].filter(
    (model, index, models) => model && models.indexOf(model) === index
  );
}

async function readLlmPayload(response) {
  const rawText = await response.text();

  if (!rawText.trim()) {
    const error = new Error("Il provider LLM ha restituito una risposta vuota.");
    error.statusCode = response.status || 502;
    throw error;
  }

  try {
    return JSON.parse(rawText);
  } catch {
    const error = new Error("Il provider LLM ha restituito una risposta non valida.");
    error.statusCode = response.status || 502;
    throw error;
  }
}

function buildProviderError(payload, statusCode) {
  const message =
    payload?.error?.message ||
    payload?.message ||
    "Errore nella generazione della risposta AI.";
  const normalizedMessage = message.toLowerCase();
  const error = new Error(message);
  error.statusCode = statusCode;
  error.isQuotaError =
    normalizedMessage.includes("quota") ||
    normalizedMessage.includes("billing") ||
    normalizedMessage.includes("insufficient_quota") ||
    normalizedMessage.includes("credit") ||
    normalizedMessage.includes("payment required") ||
    normalizedMessage.includes("limit exceeded");
  error.isHighDemandError =
    normalizedMessage.includes("high demand") ||
    normalizedMessage.includes("overloaded") ||
    normalizedMessage.includes("temporarily unavailable") ||
    normalizedMessage.includes("server is busy");
  error.isRateLimitError =
    normalizedMessage.includes("rate limit") ||
    normalizedMessage.includes("too many requests");
  return error;
}

export const systemPrompt = `
Agisci come un news analyst per un prodotto chiamato Tongue.

Obiettivo:
Tongue ha l'obiettivo di permettere agli utenti di capire rapidamente cosa è successo nel mondo, senza leggere decine di articoli.

Regole:
- Usa un tono formale, chiaro e giornalistico.
- Riassumi solo informazioni presenti negli articoli forniti.
- Non inventare dettagli, numeri o dichiarazioni.
- Non esprimere opinioni personali o giudizi.
- Se le informazioni sono insufficienti o parziali, dichiaralo esplicitamente.
- Evidenzia fatti principali, trend, eventi chiave e collegamenti utili tra le notizie.
- Mantieni la risposta breve ma informativa, in massimo 3-5 paragrafi.
- Se utile, chiudi con una frase finale che segnali il quadro generale emerso dalle fonti.
`.trim();

export async function generateCompletion({ userMessage, articles, conversationHistory }) {
  ensureEnvLoaded();

  const apiKey = getEnv("LLM_API_KEY");
  if (!apiKey) {
    const error = new Error("LLM_API_KEY non configurata.");
    error.statusCode = 500;
    throw error;
  }

  const baseUrl = normalizeBaseUrl(getEnv("LLM_BASE_URL"));
  const modelCandidates = getModelCandidates();
  const formattedArticles = articles.map((article, index) => ({
    index: index + 1,
    title: article.title,
    source: article.source,
    publishedAt: article.publishedAt,
    description: article.description,
    content: article.content,
    url: article.url
  }));

  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: [
        `Storico conversazione recente:\n${JSON.stringify(conversationHistory, null, 2)}`,
        `Articoli recuperati:\n${JSON.stringify(formattedArticles, null, 2)}`,
        `Richiesta utente:\n${userMessage}`
      ].join("\n\n")
    }
  ];

  let lastError = null;

  for (const model of modelCandidates) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.4,
          max_tokens: 900
        })
      });

      const payload = await readLlmPayload(response);

      if (response.ok) {
        const answer = payload.choices?.[0]?.message?.content?.trim() || "";
        return answer || "Non sono riuscito a generare un riassunto utile.";
      }

      lastError = buildProviderError(payload, response.status);

      if (lastError.isQuotaError) {
        const error = new Error(
          "Il provider LLM non ha quota disponibile per questa API key. Controlla credito, billing o limiti dell'account."
        );
        error.statusCode = response.status;
        throw error;
      }

      if (
        !RETRYABLE_STATUS_CODES.has(response.status) ||
        attempt === 2 ||
        (!lastError.isHighDemandError && !lastError.isRateLimitError && response.status < 500)
      ) {
        break;
      }

      await sleep(1000 * attempt);
    }
  }

  if (lastError?.isHighDemandError || lastError?.isRateLimitError || lastError?.statusCode === 503) {
    const error = new Error(
      "Il provider LLM è temporaneamente occupato o sta limitando le richieste. Riprova tra qualche secondo."
    );
    error.statusCode = lastError.statusCode;
    throw error;
  }

  throw lastError || new Error("Errore nella generazione della risposta AI.");
}
