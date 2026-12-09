const router = require('express').Router();
const pool = require('../db');

// GET /api/categorie
// Elenco delle categorie dei corsi (autenticato: il controllo è in app.js)
router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT categoria_id AS "categoriaId",
            nome         AS "nome"
     FROM categorie
     ORDER BY nome ASC`
  );

  res.json(rows);
});

module.exports = router;
