const jwt = require('jsonwebtoken');

const NOME_COOKIE = 'token';
const DURATA_MS = 8 * 60 * 60 * 1000; // come la scadenza del token (8 ore)

// Opzioni del cookie di sessione.
// - httpOnly: il JavaScript della pagina non può leggerlo, quindi un XSS non può rubare il token
// - sameSite strict: il browser non lo manda nelle richieste partite da altri siti (difesa da CSRF)
// - secure: solo su HTTPS (in produzione)
// - path /api: viene inviato solo alle API, non a ogni file del frontend
function opzioniCookie() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api',
  };
}

// Legge un cookie dall'header "Cookie" (senza dipendenze esterne)
function leggiCookie(req, nome) {
  for (const parte of (req.headers.cookie || '').split(';')) {
    const [chiave, ...resto] = parte.trim().split('=');
    if (chiave === nome) {
      try {
        return decodeURIComponent(resto.join('='));
      } catch {
        return null;
      }
    }
  }
  return null;
}

// Il token arriva dal cookie (frontend) oppure da "Authorization: Bearer <token>" (client API, es. Postman)
function estraiToken(req) {
  const daCookie = leggiCookie(req, NOME_COOKIE);
  if (daCookie) return daCookie;

  const [tipo, token] = (req.headers.authorization || '').split(' ');
  return tipo === 'Bearer' && token ? token : null;
}

// Verifica la firma del token e mette utenteId e ruolo in req.utente
function verificaToken(req, res, next) {
  const token = estraiToken(req);
  if (!token) {
    return res.status(401).json({ errore: 'Token mancante' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.utente = { utenteId: payload.utenteId, ruolo: payload.ruolo };
    next();
  } catch {
    return res.status(401).json({ errore: 'Token non valido o scaduto' });
  }
}

module.exports = { verificaToken, opzioniCookie, NOME_COOKIE, DURATA_MS };
