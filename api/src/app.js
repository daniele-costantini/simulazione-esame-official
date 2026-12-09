const path = require('path');
const express = require('express');
const { verificaToken } = require('./middleware/auth');
const { nonTrovato, gestioneErrori } = require('./middleware/errori');

const app = express();
app.use(express.json());

// Route pubbliche: registrazione e login
app.use('/api/utenti', require('./routes/utenti'));

// Route riservate: richiedono il token. Il controllo del ruolo è nelle singole route.
app.use('/api/categorie', verificaToken, require('./routes/categorie'));
app.use('/api/corsi', verificaToken, require('./routes/corsi'));
app.use('/api/assegnazioni-corsi', verificaToken, require('./routes/assegnazioni'));
app.use('/api/statistiche', verificaToken, require('./routes/statistiche'));

// API inesistenti: 404 in JSON (prima del frontend, che altrimenti risponderebbe con index.html)
app.use('/api', nonTrovato);

// Serve il frontend compilato (cartella "public", presente solo dopo il deploy)
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));
app.get('/{*splat}', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

app.use(gestioneErrori);

module.exports = app;
