-- Statistiche per mese e categoria (solo referente Academy)
-- Il mese è quello della data di assegnazione. Le assegnazioni annullate sono escluse.
-- $1 = mese (opzionale, 'YYYY-MM')
-- $2 = nome categoria (opzionale, senza distinzione maiuscole/minuscole)
-- $3 = utente_id del dipendente (opzionale)
-- $4 = data_da (opzionale, DATE, inclusa)
-- $5 = data_a (opzionale, DATE, inclusa)

SELECT
    to_char(date_trunc('month', a.data_assegnazione), 'YYYY-MM') AS "mese",
    cat.nome                                                      AS "categoria",
    COUNT(*)::INT                                                 AS "numeroAssegnazioni",
    (COUNT(*) FILTER (WHERE a.stato = 'Completato'))::INT         AS "numeroCompletamenti",
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE a.stato = 'Completato') / COUNT(*),
        2
    )::FLOAT8                                                     AS "percentualeCompletamento"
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
ORDER BY "mese", "categoria";
