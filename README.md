# Tongue AI News Chatbot

Provalo su RENDER al link: https://chatbot-sng9.onrender.com/ [https://chatbot-sng9.onrender.com/]

Chatbot AI full-stack progettato per Tongue, pensato per aiutare l'utente a capire rapidamente cosa è successo nel mondo a partire da articoli di testate giornalistiche.

L'utente seleziona una data, scrive in linguaggio naturale l'argomento che vuole approfondire e il sistema:

- recupera gli articoli più pertinenti da un provider news
- costruisce una query di ricerca pulita a partire dal testo dell'utente
- invia articoli, storico conversazione e prompt di sistema a un provider LLM
- restituisce un riassunto breve, chiaro e in stile giornalistico

Se il provider LLM non è disponibile o non ha quota, il backend usa un fallback locale e genera comunque un riepilogo basato sugli articoli trovati.

## Obiettivo del progetto

Il progetto nasce dal brief Tongue:

- frontend React minimal con singolo input-box
- backend Node.js + Express
- un solo endpoint per gestire la chat
- integrazione con provider news
- integrazione con LLM
- persistenza conversazionale

L'obiettivo è offrire una UX semplice: l'utente non deve leggere decine di articoli, ma ricevere una sintesi rapida e comprensibile.

## Stack

- React + Vite
- Node.js + Express
- NewsAPI oppure New York Times API
- provider LLM OpenAI-compatible
- persistenza locale su file JSON

## Struttura del progetto

```text
Chatbot/
├─ client/
│  ├─ src/
│  │  ├─ App.jsx
│  │  ├─ styles.css
│  │  └─ assets/
│  ├─ index.html
│  └─ vite.config.js
├─ server/
│  ├─ data/
│  │  └─ conversations.json
│  └─ src/
│     ├─ bootstrap.js
│     ├─ index.js
│     └─ services/
│        ├─ chatbotService.js
│        ├─ conversationStore.js
│        ├─ envLoader.js
│        ├─ llmService.js
│        ├─ localSummaryService.js
│        ├─ newsService.js
│        └─ queryService.js
├─ package.json
└─ README.md
```

## Come funziona

### 1. Frontend

Il frontend si trova in [client/src/App.jsx](./client/src/App.jsx).

Permette di:

- scegliere una data
- scrivere una richiesta in linguaggio naturale
- inviare la richiesta al backend
- visualizzare risposta, fonti e stato del fallback

La data di default è impostata a ieri, perché molti provider news restituiscono risultati più affidabili sul giorno precedente rispetto al giorno corrente.

### 2. Backend

Il backend espone un solo endpoint:

`POST /api/chat`

Body di esempio:

```json
{
  "conversationId": "uuid",
  "message": "Riassumi le notizie principali su clima ed economia",
  "date": "2026-04-10"
}
```

Il flusso è questo:

1. legge lo storico della conversazione
2. trasforma il messaggio in una query più adatta al provider news
3. recupera gli articoli
4. invia articoli + storico + prompt al provider LLM
5. salva la conversazione
6. restituisce risposta e fonti

### 3. Query extraction

[server/src/services/queryService.js](./server/src/services/queryService.js) serve a trasformare il testo naturale dell'utente in una query più utile per NewsAPI.

Esempio:

- input utente: `Perfavore, puoi riassumermi le notizie più importanti riguardo al clima?`
- query costruita: `clima`

Questo evita di inviare al provider news frasi troppo lunghe o poco efficaci come query letterale.

### 4. Persistenza

Lo storico conversazionale viene salvato in:

[server/data/conversations.json](./server/data/conversations.json)

È una soluzione semplice e adatta a un progetto/demo. Non è pensata per ambienti di produzione ad alto traffico.

### 5. Fallback locale

Se il provider LLM non risponde o non ha quota disponibile, il backend usa [server/src/services/localSummaryService.js](./server/src/services/localSummaryService.js) per costruire un riepilogo locale basato sugli articoli trovati.

In questo modo il chatbot continua a funzionare anche in caso di problemi temporanei del provider AI.

## Configurazione ambiente

Copia [.env.example](./.env.example) in `.env` e compila le variabili.

Esempio:

```env
LLM_API_KEY=your_llm_api_key
LLM_BASE_URL=https://api.llmapi.ai/v1
LLM_MODEL=gpt-4o
LLM_FALLBACK_MODELS=gpt-4o-mini
NEWS_API_KEY=your_news_api_key
NEWS_API_PROVIDER=newsapi
PORT=3011
CLIENT_URL=http://localhost:5173
```

### Variabili principali

- `LLM_API_KEY`: chiave del provider LLM
- `LLM_BASE_URL`: base URL del provider OpenAI-compatible
- `LLM_MODEL`: modello principale
- `LLM_FALLBACK_MODELS`: modelli fallback separati da virgola
- `NEWS_API_KEY`: chiave del provider news
- `NEWS_API_PROVIDER`: `newsapi` oppure `nyt`
- `PORT`: porta backend locale
- `CLIENT_URL`: origine consentita dal backend in locale

## Avvio in locale

Installa le dipendenze:

```bash
npm install
```

Avvia frontend e backend insieme:

```bash
npm run dev
```

Indirizzi locali:

- frontend: `http://localhost:5173`
- backend: `http://localhost:3011`

Health check:

- `GET /api/health`

## Build di produzione

```bash
npm run build
npm start
```

In produzione il backend serve anche la build del frontend.

## Limiti attuali

- la persistenza usa un file JSON locale
- non ci sono test automatici
- la qualità del riassunto dipende dal provider news e dal provider LLM
- il fallback locale è utile, ma meno raffinato di una vera sintesi AI

## Possibili miglioramenti

- database reale per la memoria conversazionale
- autenticazione utenti
- cronologia chat lato interfaccia
- ranking migliore delle fonti
- filtri per categorie news
- streaming della risposta
- test automatici backend e frontend

## Autore

Davide
