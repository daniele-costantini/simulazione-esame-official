const router = require('express').Router();
const pool = require('../db');
const { soloReferente } = require('../middleware/ruolo');
const { validaId, erroreCorso } = require('../validazione');

router.param('id', validaId);

// Colonne del corso (la tabella corsi deve avere alias "c")
const COLONNE_CORSO = `c.corso_id      AS "corsoId",
                       c.titolo        AS "titolo",
                       c.descrizione   AS "descrizione",
                       c.categoria_id  AS "categoriaId",
                       c.durata_ore    AS "durataOre",
                       c.obbligatorio  AS "obbligatorio",
                       c.attivo        AS "attivo"`;

// GET /api/corsi
router.get('/', soloReferente, async (req, res) => {
    const { categoria, attivo } = req.query;

    if (categoria !== undefined && !/^\d+$/.test(categoria)) {
        return res.status(400).json({ errore: 'categoria non valida' });
    }
    if (attivo !== undefined && attivo !== 'true' && attivo !== 'false') {
        return res.status(400).json({ errore: 'attivo deve essere true o false' });
    }

    const { rows } = await pool.query(
        `SELECT ${COLONNE_CORSO},
                cat.nome                      AS "categoria",
                COUNT(a.assegnazione_id)::INT AS "numeroAssegnazioni"
         FROM corsi c
         JOIN categorie cat ON cat.categoria_id = c.categoria_id
         LEFT JOIN assegnazioni a ON a.corso_id = c.corso_id
         WHERE ($1::INT IS NULL OR c.categoria_id = $1::INT)
           AND ($2::BOOLEAN IS NULL OR c.attivo = $2::BOOLEAN)
         GROUP BY c.corso_id, cat.nome
         ORDER BY cat.nome, c.titolo`,
        [categoria ?? null, attivo ?? null]
    );

    res.json(rows);
});

// GET /api/corsi/:id
router.get('/:id', soloReferente, async (req, res) => {
    const { rows } = await pool.query(
        `SELECT ${COLONNE_CORSO},
                cat.nome AS "categoria"
         FROM corsi c
         JOIN categorie cat ON cat.categoria_id = c.categoria_id
         WHERE c.corso_id = $1`,
        [Number(req.params.id)]
    );

    if (rows.length === 0) {
        return res.status(404).json({ errore: 'Corso non trovato' });
    }

    res.json(rows[0]);
});

// POST /api/corsi
router.post('/', soloReferente, async (req, res) => {
    const errore = erroreCorso(req.body);
    if (errore) {
        return res.status(400).json({ errore });
    }
    const { titolo, descrizione, categoriaId, durataOre, obbligatorio } = req.body;

    try {
        const { rows } = await pool.query(
            `INSERT INTO corsi AS c (titolo, descrizione, categoria_id, durata_ore, obbligatorio)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING ${COLONNE_CORSO}`,
            [titolo.trim(), descrizione?.trim() || null, categoriaId, durataOre, obbligatorio ?? false]
        );

        res.status(201).json(rows[0]);
    } catch (err) {
        if (err.code === '23503') {
            return res.status(400).json({ errore: 'Categoria inesistente' });
        }
        throw err;
    }
});

// PUT /api/corsi/:id
router.put('/:id', soloReferente, async (req, res) => {
    const errore = erroreCorso(req.body);
    if (errore) {
        return res.status(400).json({ errore });
    }
    const { titolo, descrizione, categoriaId, durataOre, obbligatorio } = req.body;

    try {
        const { rows } = await pool.query(
            `UPDATE corsi AS c
             SET titolo       = $2,
                 descrizione  = $3,
                 categoria_id = $4,
                 durata_ore   = $5,
                 obbligatorio = $6
             WHERE c.corso_id = $1
             RETURNING ${COLONNE_CORSO}`,
            [Number(req.params.id), titolo.trim(), descrizione?.trim() || null, categoriaId, durataOre, obbligatorio ?? false]
        );

        if (rows.length === 0) {
            return res.status(404).json({ errore: 'Corso non trovato' });
        }

        res.json(rows[0]);
    } catch (err) {
        if (err.code === '23503') {
            return res.status(400).json({ errore: 'Categoria inesistente' });
        }
        throw err;
    }
});

// Disattiva o riattiva un corso: 404 se non esiste, 409 se è già nello stato richiesto
function impostaAttivo(attivo, erroreGiaImpostato) {
    return async (req, res) => {
        const id = Number(req.params.id);

        const { rows } = await pool.query(
            `UPDATE corsi
             SET attivo = $2::BOOLEAN
             WHERE corso_id = $1 AND attivo <> $2::BOOLEAN
             RETURNING corso_id AS "corsoId",
                       titolo   AS "titolo",
                       attivo   AS "attivo"`,
            [id, attivo]
        );

        if (rows.length === 0) {
            const { rowCount } = await pool.query('SELECT 1 FROM corsi WHERE corso_id = $1', [id]);
            if (rowCount === 0) {
                return res.status(404).json({ errore: 'Corso non trovato' });
            }
            return res.status(409).json({ errore: erroreGiaImpostato });
        }

        res.json(rows[0]);
    };
}

// PATCH /api/corsi/:id/disattiva
router.patch('/:id/disattiva', soloReferente, impostaAttivo(false, 'Il corso è già disattivato'));

// PATCH /api/corsi/:id/riattiva
router.patch('/:id/riattiva', soloReferente, impostaAttivo(true, 'Il corso è già attivo'));

// DELETE /api/corsi/:id
router.delete('/:id', soloReferente, async (req, res) => {
    const id = Number(req.params.id);

    const { rowCount: esiste } = await pool.query(
        'SELECT 1 FROM corsi WHERE corso_id = $1',
        [id]
    );
    if (esiste === 0) {
        return res.status(404).json({ errore: 'Corso non trovato' });
    }

    try {
        await pool.query('DELETE FROM corsi WHERE corso_id = $1', [id]);

        res.status(204).end();
    } catch (err) {
        if (err.code === '23503') {
            return res.status(409).json({
                errore: 'Il corso ha assegnazioni collegate: non può essere eliminato, puoi disattivarlo'
            });
        }
        throw err;
    }
});

module.exports = router;
