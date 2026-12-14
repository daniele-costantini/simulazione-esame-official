const router = require('express').Router();
const pool = require('../db');
const { soloReferente } = require('../middleware/ruolo');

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
       `SELECT c.corso_id             AS "corsoId",
            c.titolo               AS "titolo",
            c.descrizione          AS "descrizione",
            c.categoria_id         AS "categoriaId",
            cat.nome               AS "categoria",
            c.durata_ore           AS "durataOre",
            c.obbligatorio         AS "obbligatorio",
            c.attivo               AS "attivo",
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
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

    const { rows } = await pool.query(
        `SELECT c.corso_id             AS "corsoId",
                c.titolo               AS "titolo",
                c.descrizione          AS "descrizione",
                c.categoria_id         AS "categoriaId",
                cat.nome               AS "categoria",
                c.durata_ore           AS "durataOre",
                c.obbligatorio         AS "obbligatorio",
                c.attivo               AS "attivo"
         FROM corsi c
         JOIN categorie cat ON cat.categoria_id = c.categoria_id
         WHERE c.corso_id = $1`,
        [Number(id)]
    );

    if (rows.length === 0) {
        return res.status(404).json({ errore: 'Corso non trovato' });
    }

    res.json(rows[0]);
});

// POST /api/corsi
router.post('/', soloReferente, async (req, res) => {
    const { titolo, descrizione, categoriaId, durataOre, obbligatorio } = req.body;

    if (typeof titolo !== 'string' || titolo.trim() === '') {
        return res.status(400).json({ errore: 'Il titolo è obbligatorio' });
    }
    if (titolo.trim().length > 150) {
        return res.status(400).json({ errore: 'Il titolo può avere al massimo 150 caratteri' });
    }
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
        return res.status(400).json({ errore: 'La categoria è obbligatoria' });
    }
    if (!Number.isInteger(durataOre) || durataOre <= 0) {
        return res.status(400).json({ errore: 'La durata deve essere un numero intero maggiore di zero' });
    }
    if (descrizione !== undefined && descrizione !== null && typeof descrizione !== 'string') {
        return res.status(400).json({ errore: 'Descrizione non valida' });
    }
    if (obbligatorio !== undefined && typeof obbligatorio !== 'boolean') {
        return res.status(400).json({ errore: 'obbligatorio deve essere true o false' });
    }

    try {
        const { rows } = await pool.query(
            `INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING corso_id      AS "corsoId",
                       titolo        AS "titolo",
                       descrizione   AS "descrizione",
                       categoria_id  AS "categoriaId",
                       durata_ore    AS "durataOre",
                       obbligatorio  AS "obbligatorio",
                       attivo        AS "attivo"`,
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
    const { id } = req.params;
    const { titolo, descrizione, categoriaId, durataOre, obbligatorio } = req.body;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }
    if (typeof titolo !== 'string' || titolo.trim() === '') {
        return res.status(400).json({ errore: 'Il titolo è obbligatorio' });
    }
    if (titolo.trim().length > 150) {
        return res.status(400).json({ errore: 'Il titolo può avere al massimo 150 caratteri' });
    }
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
        return res.status(400).json({ errore: 'La categoria è obbligatoria' });
    }
    if (!Number.isInteger(durataOre) || durataOre <= 0) {
        return res.status(400).json({ errore: 'La durata deve essere un numero intero maggiore di zero' });
    }
    if (descrizione !== undefined && descrizione !== null && typeof descrizione !== 'string') {
        return res.status(400).json({ errore: 'Descrizione non valida' });
    }
    if (obbligatorio !== undefined && typeof obbligatorio !== 'boolean') {
        return res.status(400).json({ errore: 'obbligatorio deve essere true o false' });
    }

    try {
        const { rows } = await pool.query(
            `UPDATE corsi
             SET titolo       = $2,
                 descrizione  = $3,
                 categoria_id = $4,
                 durata_ore   = $5,
                 obbligatorio = $6
             WHERE corso_id = $1
             RETURNING corso_id      AS "corsoId",
                       titolo        AS "titolo",
                       descrizione   AS "descrizione",
                       categoria_id  AS "categoriaId",
                       durata_ore    AS "durataOre",
                       obbligatorio  AS "obbligatorio",
                       attivo        AS "attivo"`,
            [Number(id), titolo.trim(), descrizione?.trim() || null, categoriaId, durataOre, obbligatorio ?? false]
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

// PATCH /api/corsi/:id/disattiva
router.patch('/:id/disattiva', soloReferente, async (req, res) => {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

    const { rows } = await pool.query(
        `UPDATE corsi
         SET attivo = FALSE
         WHERE corso_id = $1 AND attivo = TRUE
         RETURNING corso_id AS "corsoId",
                   titolo   AS "titolo",
                   attivo   AS "attivo"`,
        [Number(id)]
    );

    if (rows.length === 0) {
        const { rowCount } = await pool.query(
            'SELECT 1 FROM corsi WHERE corso_id = $1',
            [Number(id)]
        );
        if (rowCount === 0) {
            return res.status(404).json({ errore: 'Corso non trovato' });
        }
        return res.status(409).json({ errore: 'Il corso è già disattivato' });
    }

    res.json(rows[0]);
});

// PATCH /api/corsi/:id/riattiva
router.patch('/:id/riattiva', soloReferente, async (req, res) => {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

    const { rows } = await pool.query(
        `UPDATE corsi
         SET attivo = TRUE
         WHERE corso_id = $1 AND attivo = FALSE
         RETURNING corso_id AS "corsoId",
                   titolo   AS "titolo",
                   attivo   AS "attivo"`,
        [Number(id)]
    );

    if (rows.length === 0) {
        const { rowCount } = await pool.query(
            'SELECT 1 FROM corsi WHERE corso_id = $1',
            [Number(id)]
        );
        if (rowCount === 0) {
            return res.status(404).json({ errore: 'Corso non trovato' });
        }
        return res.status(409).json({ errore: 'Il corso è già attivo' });
    }

    res.json(rows[0]);
});

// DELETE /api/corsi/:id
router.delete('/:id', soloReferente, async (req, res) => {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

    const { rowCount: esiste } = await pool.query(
        'SELECT 1 FROM corsi WHERE corso_id = $1',
        [Number(id)]
    );
    if (esiste === 0) {
        return res.status(404).json({ errore: 'Corso non trovato' });
    }

    try {
        await pool.query('DELETE FROM corsi WHERE corso_id = $1', [Number(id)]);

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