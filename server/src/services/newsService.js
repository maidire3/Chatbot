import { ensureEnvLoaded, getEnv } from "./envLoader.js";

function getRequiredNewsApiKey() {
  ensureEnvLoaded();
  const apiKey = getEnv("NEWS_API_KEY");

  if (!apiKey) {
    const error = new Error("NEWS_API_KEY non configurata.");
    error.statusCode = 500;
    throw error;
  }

  return apiKey;
}

async function readNewsPayload(response, fallbackMessage) {
  const rawText = await response.text();

  if (!rawText.trim()) {
    const error = new Error(fallbackMessage);
    error.statusCode = response.status || 502;
    throw error;
  }

  try {
    return JSON.parse(rawText);
  } catch {
    const error = new Error("Il provider news ha restituito una risposta non valida.");
    error.statusCode = response.status || 502;
    throw error;
  }
}

function normalizeNewsApiArticle(article) {
  return {
    title: article.title,
    description: article.description,
    content: article.content,
    source: article.source?.name || "NewsAPI",
    url: article.url,
    publishedAt: article.publishedAt
  };
}

function normalizeNytArticle(article) {
  return {
    title: article.headline?.main,
    description: article.abstract,
    content: article.lead_paragraph,
    source: "The New York Times",
    url: article.web_url,
    publishedAt: article.pub_date
  };
}

async function fetchFromNewsApi(query, date) {
  const apiKey = getRequiredNewsApiKey();

  const params = new URLSearchParams({
    q: query,
    from: date,
    to: date,
    searchIn: "title,description",
    sortBy: "relevancy",
    pageSize: "8",
    apiKey
  });

  const response = await fetch(`https://newsapi.org/v2/everything?${params}`);
  const payload = await readNewsPayload(response, "Errore nel recupero articoli da NewsAPI.");

  if (!response.ok) {
    const error = new Error(payload.message || "Errore nel recupero articoli da NewsAPI.");
    error.statusCode = response.status;
    throw error;
  }

  return (payload.articles || []).map(normalizeNewsApiArticle);
}

async function fetchFromNyt(query, date) {
  const apiKey = getRequiredNewsApiKey();

  const params = new URLSearchParams({
    "api-key": apiKey,
    q: query,
    begin_date: date.replaceAll("-", ""),
    end_date: date.replaceAll("-", ""),
    sort: "relevance"
  });

  const response = await fetch(`https://api.nytimes.com/svc/search/v2/articlesearch.json?${params}`);
  const payload = await readNewsPayload(
    response,
    "Errore nel recupero articoli dal New York Times."
  );

  if (!response.ok) {
    const error = new Error(payload.fault?.faultstring || "Errore nel recupero articoli dal New York Times.");
    error.statusCode = response.status;
    throw error;
  }

  return (payload.response?.docs || []).map(normalizeNytArticle);
}

export async function fetchNewsArticles({ query, date }) {
  ensureEnvLoaded();
  const safeQuery = query.trim() || "notizie principali";
  const provider = getEnv("NEWS_API_PROVIDER") || "newsapi";

  if (provider === "nyt") {
    return fetchFromNyt(safeQuery, date);
  }

  return fetchFromNewsApi(safeQuery, date);
}
