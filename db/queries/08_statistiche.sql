-- Statistiche per mese e categoria (solo referente Academy)
-- Il mese è quello della data di assegnazione. Le assegnazioni annullate sono escluse.
-- $1 = data_da (opzionale, DATE, inclusa)
-- $2 = data_a (opzionale, DATE, inclusa)
-- $3 = categoria_id (opzionale)
-- $4 = utente_id del dipendente (opzionale)

SELECT
    to_char(date_trunc('month', a.data_assegnazione), 'YYYY-MM') AS mese,
    cat.nome AS categoria,
    COUNT(*) AS numero_assegnazioni,
    COUNT(*) FILTER (WHERE a.stato = 'Completato') AS numero_completamenti,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE a.stato = 'Completato') / COUNT(*),
        2
    ) AS percentuale_completamento
FROM assegnazioni a
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie cat ON cat.categoria_id = c.categoria_id
WHERE a.stato <> 'Annullato'
    AND ($1::DATE IS NULL OR a.data_assegnazione >= $1::DATE)
    AND ($2::DATE IS NULL OR a.data_assegnazione <= $2::DATE)
    AND ($3::INT IS NULL OR c.categoria_id = $3::INT)
    AND ($4::INT IS NULL OR a.utente_id = $4::INT)
GROUP BY date_trunc('month', a.data_assegnazione), cat.nome
ORDER BY mese, categoria;
