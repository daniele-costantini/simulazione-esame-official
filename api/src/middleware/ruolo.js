// Da usare dopo verificaToken: lascia passare solo i referenti Academy
function soloReferente(req, res, next) {
  if (req.utente.ruolo !== 'Referente Academy') {
    return res.status(403).json({ errore: 'Operazione riservata al referente Academy' });
  }
  next();
}

// Da usare dopo verificaToken: lascia passare solo i dipendenti
function soloDipendente(req, res, next) {
  if (req.utente.ruolo !== 'Dipendente') {
    return res.status(403).json({ errore: 'Operazione riservata al dipendente' });
  }
  next();
}

module.exports = { soloReferente, soloDipendente };
