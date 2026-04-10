# Tongue AI News Chatbot

Chatbot AI full-stack per Tongue: frontend React minimale e backend Node.js + Express con integrazione LLM, recupero news e persistenza conversazionale.

## Stack

- React + Vite
- Node.js + Express
- Provider LLM OpenAI-compatible per il riassunto intelligente
- NewsAPI o New York Times API per il recupero degli articoli
- Persistenza locale su file JSON per lo storico chat

## Setup

1. Copia `.env.example` in `.env`
2. Inserisci almeno:
   - `LLM_API_KEY`
   - `NEWS_API_KEY`
3. Installa le dipendenze:

```bash
npm install
```

4. Avvia il progetto in sviluppo:

```bash
npm run dev
```

## Endpoint backend

`POST /api/chat`

Body:

```json
{
  "conversationId": "uuid",
  "message": "Cosa è successo sul tema energia in Europa?",
  "date": "2026-04-10"
}
```

## Deploy

Puoi fare deploy su Render con un unico servizio Node:

- Build command: `npm install && npm run build`
- Start command: `npm start`

Il backend serve automaticamente la build del frontend in produzione.
