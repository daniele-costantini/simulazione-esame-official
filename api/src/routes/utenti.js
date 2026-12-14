const router = require('express').Router();
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { verificaToken, opzioniCookie, NOME_COOKIE, DURATA_MS } = require('../middleware/auth');
const { soloReferente } = require('../middleware/ruolo');

// POST /api/utenti/register
router.post('/register', async (req, res) => {
  const { nome, cognome, email, password } = req.body;

  const campi = [nome, cognome, email, password];
  if (campi.some((c) => typeof c !== 'string' || c.trim() === '')) {
    return res.status(400).json({ errore: 'Campi obbligatori mancanti' });
  }

  const emailPulita = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPulita) || emailPulita.length > 100) {
    return res.status(400).json({ errore: 'Email non valida' });
  }
  if (nome.trim().length > 50 || cognome.trim().length > 50) {
    return res.status(400).json({ errore: 'Nome e cognome possono avere al massimo 50 caratteri' });
  }

  try {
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

    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ errore: 'Email già registrata' });
    }
    throw err;
  }
});

// POST /api/utenti/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string' || email.trim() === '' || password === '') {
    return res.status(400).json({ errore: 'Email e password obbligatorie' });
  }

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
router.post('/logout', (_req, res) => {
  res.clearCookie(NOME_COOKIE, opzioniCookie());
  res.status(204).end();
});

// GET /api/utenti/me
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

  if (rows.length === 0) {
    return res.status(401).json({ errore: 'Utente non più esistente' });
  }

  res.json(rows[0]);
});

// GET /api/utenti
router.get('/', verificaToken, soloReferente, async (req, res) => {
  const { ricerca } = req.query;

  if (ricerca !== undefined && typeof ricerca !== 'string') {
    return res.status(400).json({ errore: 'ricerca non valida' });
  }
  const testo = ricerca?.trim() || null;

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
