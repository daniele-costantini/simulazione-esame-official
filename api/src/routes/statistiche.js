const router = require('express').Router();
const pool = require('../db');
const { soloReferente } = require('../middleware/ruolo');

// GET /api/statistiche/academy
// Assegnazioni e completamenti per mese e categoria, con percentuale di completamento (solo referente).
// Filtri opzionali: ?mese=YYYY-MM  &da=YYYY-MM-DD &a=YYYY-MM-DD (periodo)
//                   &categoria=<nome>  &dipendente=<id>
// Il mese è quello della data di assegnazione. Le assegnazioni annullate non contano.
router.get('/academy', soloReferente, async (req, res) => {
    const { mese, da, a, categoria, dipendente } = req.query;
    const reData = /^\d{4}-\d{2}-\d{2}$/;

    // 1. Validazione dei filtri
    if (mese !== undefined && !/^\d{4}-(0[1-9]|1[0-2])$/.test(mese)) {
        return res.status(400).json({ errore: 'mese non valido (YYYY-MM)' });
    }
    if ((da !== undefined && !reData.test(da)) || (a !== undefined && !reData.test(a))) {
        return res.status(400).json({ errore: 'Formato data non valido (YYYY-MM-DD)' });
    }
    if (da !== undefined && a !== undefined && a < da) {
        return res.status(400).json({ errore: 'La data finale non può precedere la data iniziale' });
    }
    if (categoria !== undefined && (typeof categoria !== 'string' || categoria.trim() === '')) {
        return res.status(400).json({ errore: 'categoria non valida' });
    }
    if (dipendente !== undefined && !/^\d+$/.test(dipendente)) {
        return res.status(400).json({ errore: 'dipendente non valido' });
    }

    // 2. Query: i filtri assenti diventano NULL e non restringono il risultato
    const { rows } = await pool.query(
        `SELECT to_char(date_trunc('month', a.data_assegnazione), 'YYYY-MM') AS "mese",
                cat.nome                                                      AS "categoria",
                COUNT(*)::INT                                                 AS "numeroAssegnazioni",
                (COUNT(*) FILTER (WHERE a.stato = 'Completato'))::INT         AS "numeroCompletamenti",
                ROUND(100.0 * COUNT(*) FILTER (WHERE a.stato = 'Completato') / COUNT(*), 2)::FLOAT8
                                                                              AS "percentualeCompletamento"
         FROM assegnazioni a
         JOIN corsi c ON c.corso_id = a.corso_id
         JOIN categorie cat ON cat.categoria_id = c.categoria_id
         WHERE a.stato <> 'Annullato'
           AND ($1::VARCHAR IS NULL OR to_char(a.data_assegnazione, 'YYYY-MM') = $1::VARCHAR)
           AND ($2::VARCHAR IS NULL OR LOWER(cat.nome) = LOWER($2::VARCHAR))
           AND ($3::INT IS NULL OR a.utente_id = $3::INT)
           AND ($4::DATE IS NULL OR a.data_assegnazione >= $4::DATE)
           AND ($5::DATE IS NULL OR a.data_assegnazione <= $5::DATE)
         GROUP BY date_trunc('month', a.data_assegnazione), cat.nome
         ORDER BY "mese", "categoria"`,
        [mese ?? null, categoria?.trim() ?? null, dipendente ?? null, da ?? null, a ?? null]
    );

    res.json(rows);
});

module.exports = router;
