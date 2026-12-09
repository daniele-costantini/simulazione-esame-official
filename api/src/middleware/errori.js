// Route inesistente
function nonTrovato(req, res) {
  res.status(404).json({ errore: 'Risorsa non trovata' });
}

// Gestore finale: in Express 5 gli errori delle route async arrivano qui da soli
// eslint-disable-next-line no-unused-vars
function gestioneErrori(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errore: 'JSON non valido' });
  }
  console.error(err);
  res.status(500).json({ errore: 'Errore interno del server' });
}

module.exports = { nonTrovato, gestioneErrori };
