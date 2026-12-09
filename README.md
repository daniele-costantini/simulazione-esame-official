# Simulazione esame – Academy aziendale

Piattaforma interna per gestire i percorsi formativi dei dipendenti. I referenti Academy creano i corsi, li organizzano per categoria e li assegnano ai dipendenti; i dipendenti consultano i corsi assegnati, vedono le scadenze e segnano i corsi come completati. I referenti consultano anche le statistiche di avanzamento per mese e categoria.

**Stato del progetto:** database, REST API e frontend completi (cartelle `db/`, `api/` e `frontend/`).

## Struttura

```
db/
  compose.yaml     PostgreSQL 17 + pgAdmin (Docker)
  schema.sql       tabelle e vincoli (cancella e ricrea le tabelle)
  seed.sql         dati iniziali di test
  queries/         le query SQL di ogni endpoint, da provare in pgAdmin
api/
  server.js        avvio: carica il .env e mette in ascolto l'app
  src/
    app.js         monta middleware e route
    db.js          connessione a PostgreSQL
    middleware/    auth.js (token), ruolo.js (permessi), errori.js
    routes/        utenti, categorie, corsi, assegnazioni, statistiche
frontend/          React + Vite (React Router)
  src/
    main.jsx       punto di ingresso: BrowserRouter e AuthProvider
    App.jsx        elenco delle route e dei ruoli che possono aprirle
    api.js         chiamate al backend (la sessione viaggia nel cookie, qui non si gestisce nessun token)
    formato.js     formattazione di date e mesi, costruzione delle query string
    context/       Auth.jsx: utente loggato, login e logout (in memoria: nel browser non si salva nulla)
                   useAuth.js: il contesto e l'hook `useAuth()` per leggerlo
    components/    Protetta (blocca le pagine senza login o col ruolo sbagliato),
                   Layout (barra di navigazione e logout), Modale, Conferma, BadgeStato
    pages/         Login, Register
      dipendente/  MieiCorsi
      referente/   Corsi, Assegnazioni, Statistiche
```

Le query in `db/queries/` servono per provare la logica in pgAdmin. Nel codice le stesse query sono scritte dentro le route di `api/src/routes/`.

## Avvio

Requisiti: Node.js 20.12 o successivo (serve `process.loadEnvFile`), Docker.

1. **Database.** Dalla cartella `db/`:
   ```powershell
   docker compose up -d
   Get-Content schema.sql | docker exec -i simulazione-esame-official psql -U admin -d simulazioneofficial
   Get-Content seed.sql   | docker exec -i simulazione-esame-official psql -U admin -d simulazioneofficial
   ```
   Alternativa: aprire pgAdmin su http://localhost:5050 ed eseguire `schema.sql` e poi `seed.sql` nel Query Tool.
   Per riportare il database ai dati iniziali basta rieseguire i due file.

2. **API.** Dalla cartella `api/`:
   ```powershell
   npm install
   copy .env.example .env      # poi compilare i valori (vedi sotto)
   npm run dev                 # oppure: npm start
   ```
   Le API rispondono su http://localhost:3000. Con `npm run dev` il server si riavvia da solo a ogni modifica; con `npm start` va riavviato a mano.

3. **Frontend.** Dalla cartella `frontend/`, con le API già avviate:
   ```powershell
   npm install
   npm run dev
   ```
   L'app si apre su http://localhost:5173. Le chiamate a `/api` vengono inoltrate da Vite alle API su `localhost:3000` (vedi `vite.config.js`), quindi non servono altre impostazioni. Per accedere si usano le credenziali di test qui sotto.

### Variabili d'ambiente (`api/.env`)

| Variabile | Valore per l'ambiente locale |
|---|---|
| `PORT` | `3000` |
| `DB_HOST` | `localhost` |
| `DB_PORT` | `5432` |
| `DB_USER` | `admin` |
| `DB_PASSWORD` | `simulazioneofficial-2026` |
| `DB_NAME` | `simulazioneofficial` |
| `JWT_SECRET` | una stringa lunga e casuale |

Il file `.env` non va consegnato né pubblicato: contiene password e segreto del token.

## Credenziali di test

| Ruolo | Email | Password |
|---|---|---|
| Referente Academy | laura.bianchi@azienda.it | `academy01` |
| Referente Academy | mario.rossi@azienda.it | `academy02` |
| Dipendente | giulia.verdi@azienda.it | `academy03` |
| Dipendente | andrea.neri@azienda.it | `academy04` |
| Dipendente | sara.gallo@azienda.it | `academy05` |
| Dipendente | luca.ferrari@azienda.it | `academy06` |
| Dipendente | elena.romano@azienda.it | `academy07` |

I dati di test comprendono assegnazioni in tutti gli stati (anche scadute) distribuite tra settembre e dicembre 2026, per provare filtri e statistiche.

## Pagine del frontend

| Percorso | Chi può aprirla | Cosa si fa |
|---|---|---|
| `/login` | Tutti | Accesso. Dopo il login il referente va a `/corsi`, il dipendente a `/miei-corsi`. |
| `/register` | Tutti | Registrazione di un nuovo dipendente. |
| `/miei-corsi` | Dipendente | Riepilogo personale (corsi assegnati, completati, da completare e percentuale), elenco dei corsi con filtro per stato e completamento. |
| `/corsi` | Referente | Elenco corsi con filtri per categoria e stato. Crea, modifica, disattiva, riattiva ed elimina. |
| `/assegnazioni` | Referente | Elenco assegnazioni con filtri per stato, dipendente, categoria, corso e scadenza. Assegna un corso, cambia la scadenza, annulla. |
| `/statistiche` | Referente | Assegnazioni e completamenti per mese e categoria, con filtri e percentuali. |

- Se la sessione scade mentre si usa l'app, la prima richiesta che riceve `401` riporta al login.
- Chi non ha fatto il login viene mandato a `/login`; chi apre una pagina non adatta al suo ruolo torna alla propria home.
- Il pulsante **Esci** è nella barra in alto. Eliminare un corso, disattivarlo, annullare un'assegnazione, segnare un corso come completato e uscire dall'account chiedono sempre una conferma.
- Questi controlli nel frontend servono solo a mostrare le pagine giuste: la sicurezza vera è nel backend, che verifica token e ruolo a ogni richiesta (`401` e `403`).

## REST API

Tutte le route, tranne registrazione, login e logout, richiedono una sessione valida. Senza sessione valida la risposta è `401`; se il ruolo non basta è `403`.

**Come funziona la sessione.** Al login il backend mette il token JWT in un cookie `token` con questi attributi:

| Attributo | Perché |
|---|---|
| `HttpOnly` | il JavaScript della pagina non può leggerlo: un attacco XSS non può rubare il token (con `localStorage` invece sì) |
| `SameSite=Strict` | il browser non lo invia nelle richieste partite da altri siti: protegge da CSRF |
| `Secure` (solo con `NODE_ENV=production`) | viaggia solo su HTTPS; in locale su `http://localhost` è disattivato |
| `Path=/api` | viene inviato solo alle API, non a ogni file del frontend |

Il frontend non salva nulla nel browser. Quando la pagina si apre o si ricarica chiede chi è loggato a `GET /api/utenti/me`, e per uscire chiama `POST /api/utenti/logout`, che cancella il cookie. Funziona perché frontend e API stanno sulla stessa origine: in sviluppo con il proxy di Vite, in produzione perché `api/` serve il frontend compilato.

Per usare le API da un client che non gestisce i cookie (Postman, curl) si può inviare il token anche come header `Authorization: Bearer <token>`: il login lo restituisce nel corpo della risposta.

| # | Metodo | Endpoint | Descrizione | Ruolo | Body / Parametri | Risposte |
|---|--------|----------|-------------|-------|------------------|----------|
| 1 | POST | `/api/utenti/register` | Registra un nuovo utente (ruolo sempre `Dipendente`) | Pubblico | `nome`, `cognome`, `email`, `password` | `201` utente · `400` dati non validi · `409` email già registrata |
| 2 | POST | `/api/utenti/login` | Login: imposta il cookie di sessione `HttpOnly` e restituisce token e dati utente | Pubblico | `email`, `password` | `200` token + utente · `400` · `401` credenziali errate |
| 3 | GET | `/api/utenti` | Elenco dei dipendenti | Referente | Query: `ricerca` (nome, cognome o email) | `200` · `401` · `403` |
| 4 | GET | `/api/categorie` | Elenco delle categorie | Autenticato | – | `200` · `401` |
| 5 | GET | `/api/corsi` | Elenco dei corsi, con il numero di assegnazioni | Referente | Query: `categoria` (id), `attivo` (`true`/`false`) | `200` · `400` · `401` · `403` |
| 6 | GET | `/api/corsi/{id}` | Dettaglio di un corso | Referente | Path: `id` | `200` · `400` · `401` · `403` · `404` |
| 7 | POST | `/api/corsi` | Crea un corso (nasce attivo) | Referente | `titolo`, `descrizione`, `categoriaId`, `durataOre`, `obbligatorio` | `201` corso · `400` · `401` · `403` |
| 8 | PUT | `/api/corsi/{id}` | Modifica un corso (non cambia lo stato attivo) | Referente | Path: `id` · Body come il punto 7 | `200` · `400` · `401` · `403` · `404` |
| 9 | PATCH | `/api/corsi/{id}/disattiva` | Disattiva un corso: non è più assegnabile | Referente | Path: `id` | `200` · `401` · `403` · `404` · `409` già disattivato |
| 10 | DELETE | `/api/corsi/{id}` | Elimina un corso | Referente | Path: `id` | `204` · `401` · `403` · `404` · `409` ha assegnazioni collegate |
| 11 | GET | `/api/assegnazioni-corsi` | Elenco assegnazioni: il dipendente vede solo le sue, il referente tutte | Dipendente / Referente | Query: `stato`, `categoria` (id), `corso` (id), `scadenzaEntro` (`YYYY-MM-DD`), `dipendente` (id, solo referente) | `200` · `400` · `401` · `403` |
| 12 | GET | `/api/assegnazioni-corsi/{id}` | Dettaglio di una assegnazione | Dipendente (solo le sue) / Referente | Path: `id` | `200` · `400` · `401` · `403` · `404` |
| 13 | POST | `/api/assegnazioni-corsi` | Assegna un corso a un dipendente | Referente | `utenteId`, `corsoId`, `dataScadenza` | `201` · `400` · `401` · `403` · `404` · `409` corso non attivo o già assegnato |
| 14 | PATCH | `/api/assegnazioni-corsi/{id}` | Modifica la scadenza (solo se `Assegnato`) | Referente | Path: `id` · Body: `dataScadenza` | `200` · `400` · `401` · `403` · `404` · `409` |
| 15 | PATCH | `/api/assegnazioni-corsi/{id}/completa` | Segna come completata una propria assegnazione | Dipendente | Path: `id` | `200` · `401` · `403` non è tua · `404` · `409` non in corso |
| 16 | PATCH | `/api/assegnazioni-corsi/{id}/annulla` | Annulla una assegnazione in corso | Referente | Path: `id` | `200` · `401` · `403` · `404` · `409` non in corso |
| 17 | GET | `/api/statistiche/academy` | Assegnazioni, completamenti e percentuale per mese e categoria | Referente | Query: `mese` (`YYYY-MM`), `da`, `a` (`YYYY-MM-DD`), `categoria` (nome), `dipendente` (id) | `200` · `400` · `401` · `403` |
| 18 | PATCH | `/api/corsi/{id}/riattiva` | Riattiva un corso disattivato: torna assegnabile | Referente | Path: `id` | `200` · `401` · `403` · `404` · `409` già attivo |
| 19 | POST | `/api/utenti/logout` | Logout: cancella il cookie di sessione | Pubblico | – | `204` |
| 20 | GET | `/api/utenti/me` | Dati dell'utente della sessione corrente (serve al frontend per ripristinare la sessione) | Autenticato | – | `200` utente · `401` |

Esempio di risposta del punto 17:

```json
[
  { "mese": "2026-11", "categoria": "Informatica", "numeroAssegnazioni": 5, "numeroCompletamenti": 2, "percentualeCompletamento": 40 }
]
```

### Note

- **Stati di una assegnazione:** `Assegnato`, `Completato`, `Scaduto`, `Annullato`. `Scaduto` non è salvato nel database: è calcolato per le assegnazioni ancora `Assegnato` con scadenza passata, ed è filtrabile come gli altri stati.
- **Utente e ruolo** arrivano sempre dal token, mai dal body o dai parametri: un dipendente non può vedere o modificare le assegnazioni di un altro.
- **Statistiche:** il mese è quello della data di assegnazione; le assegnazioni annullate non sono conteggiate.
- **Corsi non attivi** non possono essere assegnati; un corso con assegnazioni collegate (anche annullate) non può essere eliminato, ma solo disattivato. Un corso disattivato si può riattivare (`/riattiva`).
- **Validazioni lato server:** email obbligatoria e univoca, password non vuota, titolo e categoria del corso obbligatori, durata maggiore di zero, scadenza non precedente alla data di assegnazione, stato tra quelli previsti. Una parte è garantita anche dai vincoli del database (`db/schema.sql`).
- **Percorsi fissi e `/:id`:** in Express i percorsi con più segmenti (come `/{id}/completa`) non si sovrappongono a `/{id}`.
