import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "";

function createConversationId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `conv-${Date.now()}`;
}

async function readJsonResponse(response) {
  const rawText = await response.text();

  if (!rawText.trim()) {
    return null;
  }

  try {
    return JSON.parse(rawText);
  } catch {
    if (!response.ok) {
      throw new Error("Il server ha restituito una risposta non valida. Riprova.");
    }

    throw new Error("Non sono riuscito a leggere la risposta del server.");
  }
}

function getDefaultNewsDate() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().slice(0, 10);
}

export default function App() {
  const [conversationId, setConversationId] = useState("");
  const [message, setMessage] = useState("");
  const [date, setDate] = useState(getDefaultNewsDate());
  const [response, setResponse] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedId = window.localStorage.getItem("tongue-conversation-id");
    if (savedId) {
      setConversationId(savedId);
      return;
    }

    const newId = createConversationId();
    window.localStorage.setItem("tongue-conversation-id", newId);
    setConversationId(newId);
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!message.trim()) {
      setError("Scrivi una richiesta prima di inviare.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          conversationId,
          message,
          date
        })
      });

      const data = await readJsonResponse(res);

      if (!res.ok) {
        throw new Error(data?.error || "Si è verificato un errore.");
      }

      if (!data) {
        throw new Error("Il server non ha restituito alcuna risposta.");
      }

      setResponse(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div className="eyebrow">Tongue AI</div>
        <h1>Le notizie che ti servono, senza lo scrolling infinito.</h1>
        <p>
          Scegli una data, scrivi cosa vuoi capire e lascia al chatbot il compito
          di leggere, filtrare e riassumere.
        </p>
      </section>

      <section className="chat-card">
        <form onSubmit={handleSubmit} className="chat-form">
          <label htmlFor="date" className="label">
            Data delle notizie
          </label>
          <input
            id="date"
            className="date-input"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />

          <label htmlFor="message" className="label">
            Cosa vuoi leggere?
          </label>
          <textarea
            id="message"
            className="message-input"
            rows="6"
            placeholder="Esempio: Riassumi le notizie principali su clima, economia e politica estera."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />

          <button type="submit" className="send-button" disabled={isLoading}>
            {isLoading ? "Analisi in corso..." : "Chiedi al chatbot"}
          </button>
        </form>

        {error ? <p className="error-box">{error}</p> : null}

        {response ? (
          <article className="response-card">
            <div className="response-header">
              <span>Risposta del chatbot</span>
              <span>{response.articlesCount} articoli analizzati</span>
            </div>

            {response.usedFallback ? (
              <p className="error-box">
                Il provider LLM non era disponibile: sto mostrando un riepilogo costruito
                direttamente dagli articoli trovati.
              </p>
            ) : null}

            <div className="response-text">
              {response.answer.split("\n").map((paragraph, index) =>
                paragraph.trim() ? <p key={index}>{paragraph}</p> : null
              )}
            </div>

            {response.sources?.length ? (
              <div className="sources-box">
                <h2>Fonti usate</h2>
                <ul>
                  {response.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noreferrer">
                        {source.title}
                      </a>
                      <span>{source.source}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </article>
        ) : (
          <div className="empty-state">
            Il riassunto comparirà qui, in uno stile breve, chiaro e giornalistico.
          </div>
        )}
      </section>
    </main>
  );
}
