const router = require('express').Router();
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { verificaToken, opzioniCookie, NOME_COOKIE, DURATA_MS } = require('../middleware/auth');
const { soloReferente } = require('../middleware/ruolo');

// POST /api/utenti/register
// Registra un nuovo utente (sempre 'Dipendente')
router.post('/register', async (req, res) => {
  const { nome, cognome, email, password } = req.body;

  // 1. Validazione: campi obbligatori
  const campi = [nome, cognome, email, password];
  if (campi.some((c) => typeof c !== 'string' || c.trim() === '')) {
    return res.status(400).json({ errore: 'Campi obbligatori mancanti' });
  }

  // 2. Validazione: lunghezze e formato email
  const emailPulita = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPulita) || emailPulita.length > 100) {
    return res.status(400).json({ errore: 'Email non valida' });
  }
  if (nome.trim().length > 50 || cognome.trim().length > 50) {
    return res.status(400).json({ errore: 'Nome e cognome possono avere al massimo 50 caratteri' });
  }

  try {
    // 3. Inserimento: hash bcrypt fatto dal DB (pgcrypto), ruolo sempre 'Dipendente'
    const { rows } = await pool.query(
      `INSERT INTO utenti (nome, cognome, email, password_hash, ruolo)
       VALUES ($1, $2, $3, crypt($4, gen_salt('bf')), 'Dipendente')
       RETURNING utente_id AS "utenteId",
                 nome      AS "nome",
                 cognome   AS "cognome",
                 email     AS "email",
                 ruolo     AS "ruolo"`,
      [nome.trim(), cognome.trim(), emailPulita, password]
    );

    // 4. 201 Created + l'utente creato (mai la password)
    res.status(201).json(rows[0]);
  } catch (err) {
    // 23505 = unique violata (email già registrata)
    if (err.code === '23505') {
      return res.status(409).json({ errore: 'Email già registrata' });
    }
    throw err;
  }
});

// POST /api/utenti/login
// Verifica le credenziali. Il token JWT viene messo in un cookie HttpOnly (non leggibile dal JavaScript
// della pagina) e restituito anche nel corpo, per i client API che usano "Authorization: Bearer".
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  // 1. Validazione: campi obbligatori
  if (typeof email !== 'string' || typeof password !== 'string' || email.trim() === '' || password === '') {
    return res.status(400).json({ errore: 'Email e password obbligatorie' });
  }

  // 2. Verifica password: crypt() ricalcola l'hash con il salt memorizzato e lo confronta
  const { rows } = await pool.query(
    `SELECT utente_id AS "utenteId",
            nome      AS "nome",
            cognome   AS "cognome",
            email     AS "email",
            ruolo     AS "ruolo"
     FROM utenti
     WHERE email = $1 AND password_hash = crypt($2, password_hash)`,
    [email.trim().toLowerCase(), password]
  );

  if (rows.length === 0) {
    return res.status(401).json({ errore: 'Credenziali errate' });
  }

  // 3. Token JWT
  const utente = rows[0];
  const token = jwt.sign(
    { utenteId: utente.utenteId, ruolo: utente.ruolo },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.cookie(NOME_COOKIE, token, { ...opzioniCookie(), maxAge: DURATA_MS });
  res.json({ token, utente });
});

// POST /api/utenti/logout
// Cancella il cookie di sessione. Pubblica: il cookie HttpOnly non si può cancellare dal frontend.
router.post('/logout', (_req, res) => {
  res.clearCookie(NOME_COOKIE, opzioniCookie());
  res.status(204).end();
});

// GET /api/utenti/me
// Dati dell'utente della sessione corrente. Serve al frontend, che non conserva nulla nel browser,
// per sapere chi è loggato quando la pagina si apre o si ricarica.
router.get('/me', verificaToken, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT utente_id AS "utenteId",
            nome      AS "nome",
            cognome   AS "cognome",
            email     AS "email",
            ruolo     AS "ruolo"
     FROM utenti
     WHERE utente_id = $1`,
    [req.utente.utenteId]
  );

  // Il token è valido ma l'utente non esiste più
  if (rows.length === 0) {
    return res.status(401).json({ errore: 'Utente non più esistente' });
  }

  res.json(rows[0]);
});

// GET /api/utenti
// Elenco dei dipendenti, con ricerca opzionale ?ricerca=<testo> su nome, cognome o email (solo referente).
// Serve al referente per scegliere a chi assegnare un corso.
router.get('/', verificaToken, soloReferente, async (req, res) => {
  const { ricerca } = req.query;

  // 1. Validazione
  if (ricerca !== undefined && typeof ricerca !== 'string') {
    return res.status(400).json({ errore: 'ricerca non valida' });
  }
  const testo = ricerca?.trim() || null;

  // 2. Query: solo dipendenti, mai la password. Senza ricerca il filtro non restringe nulla.
  const { rows } = await pool.query(
    `SELECT utente_id AS "utenteId",
            nome      AS "nome",
            cognome   AS "cognome",
            email     AS "email"
     FROM utenti
     WHERE ruolo = 'Dipendente'
       AND ($1::VARCHAR IS NULL
            OR nome    ILIKE '%' || $1::VARCHAR || '%'
            OR cognome ILIKE '%' || $1::VARCHAR || '%'
            OR email   ILIKE '%' || $1::VARCHAR || '%')
     ORDER BY cognome, nome`,
    [testo]
  );

  res.json(rows);
});

module.exports = router;
