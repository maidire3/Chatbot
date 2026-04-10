const STOP_WORDS = new Set([
  "a",
  "about",
  "agli",
  "ai",
  "al",
  "alla",
  "alle",
  "all",
  "anche",
  "che",
  "con",
  "cosa",
  "d",
  "da",
  "degli",
  "dei",
  "del",
  "dell",
  "della",
  "delle",
  "di",
  "do",
  "dove",
  "e",
  "ed",
  "gli",
  "i",
  "il",
  "in",
  "io",
  "la",
  "le",
  "main",
  "fammi",
  "mi",
  "news",
  "notizie",
  "of",
  "on",
  "per",
  "piu",
  "please",
  "principali",
  "puoi",
  "riassumi",
  "riassunto",
  "riassumere",
  "show",
  "sintetizza",
  "su",
  "sui",
  "sugli",
  "sull",
  "sulla",
  "sulle",
  "sullo",
  "summarize",
  "summary",
  "the",
  "today",
  "trova",
  "tu",
  "ultime",
  "voglio",
  "want",
  "what"
]);

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildNewsSearchQuery(userMessage) {
  const normalized = normalizeText(userMessage);
  const tokens = normalized
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length > 2)
    .filter((token) => !STOP_WORDS.has(token));

  const uniqueTokens = [...new Set(tokens)];

  if (!uniqueTokens.length) {
    return "world";
  }

  return uniqueTokens.slice(0, 6).join(" OR ");
}
