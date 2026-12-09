const jwt = require('jsonwebtoken');

// Legge "Authorization: Bearer <token>", verifica la firma e mette utenteId e ruolo in req.utente
function verificaToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [tipo, token] = header.split(' ');

  if (tipo !== 'Bearer' || !token) {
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

module.exports = { verificaToken };
