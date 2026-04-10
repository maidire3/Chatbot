import { appendConversationMessage, getConversationHistory } from "./conversationStore.js";
import { generateCompletion } from "./llmService.js";
import { generateLocalSummary } from "./localSummaryService.js";
import { fetchNewsArticles } from "./newsService.js";
import { buildNewsSearchQuery } from "./queryService.js";

export async function generateNewsSummary({ conversationId, userMessage, date }) {
  const conversationHistory = await getConversationHistory(conversationId);
  const newsSearchQuery = buildNewsSearchQuery(userMessage);
  const articles = await fetchNewsArticles({
    query: newsSearchQuery,
    date
  });

  if (!articles.length) {
    const fallbackAnswer =
      "Non ho trovato articoli sufficienti per questa data e questa richiesta. Prova a usare un tema piu specifico oppure una data diversa.";

    await appendConversationMessage(conversationId, {
      role: "user",
      content: userMessage,
      date
    });
    await appendConversationMessage(conversationId, {
      role: "assistant",
      content: fallbackAnswer,
      articlesCount: 0,
      searchQuery: newsSearchQuery
    });

    return {
      answer: fallbackAnswer,
      sources: [],
      articlesCount: 0,
      searchQuery: newsSearchQuery
    };
  }

  let answer = "";
  let usedFallback = false;

  try {
    answer = await generateCompletion({
      userMessage,
      articles,
      conversationHistory
    });
  } catch (error) {
    if (error.statusCode === 429 || error.statusCode === 503) {
      answer = generateLocalSummary({
        userMessage,
        articles
      });
      usedFallback = true;
    } else {
      throw error;
    }
  }

  await appendConversationMessage(conversationId, {
    role: "user",
    content: userMessage,
    date
  });
  await appendConversationMessage(conversationId, {
    role: "assistant",
    content: answer,
    articlesCount: articles.length,
    searchQuery: newsSearchQuery,
    usedFallback
  });

  return {
    answer,
    articlesCount: articles.length,
    searchQuery: newsSearchQuery,
    usedFallback,
    sources: articles.slice(0, 5).map((article) => ({
      title: article.title,
      source: article.source,
      url: article.url
    }))
  };
}
