function shorten(text, limit = 220) {
  if (!text) {
    return "";
  }

  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= limit) {
    return normalized;
  }

  return `${normalized.slice(0, limit - 3).trim()}...`;
}

function uniqueByUrl(articles) {
  const seen = new Set();
  return articles.filter((article) => {
    const key = article.url || article.title;
    if (!key || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function generateLocalSummary({ userMessage, articles }) {
  const selectedArticles = uniqueByUrl(articles).slice(0, 4);
  const intros = [
    `Ho analizzato ${articles.length} articoli collegati alla richiesta "${userMessage}".`,
    "In attesa che il servizio AI torni disponibile, ecco un riepilogo costruito direttamente dalle fonti recuperate."
  ];

  const articleParagraphs = selectedArticles.map((article, index) => {
    const details = shorten(article.description || article.content || "Dettagli non disponibili.");
    const source = article.source ? ` Fonte: ${article.source}.` : "";
    return `${index + 1}. ${article.title || "Titolo non disponibile"}. ${details}${source}`;
  });

  const closing =
    "Questo riepilogo è automatico e basato solo sui contenuti raccolti: se vuoi, puoi riprovare più tardi per ottenere una sintesi AI più rifinita.";

  return [...intros, ...articleParagraphs, closing].join("\n\n");
}
