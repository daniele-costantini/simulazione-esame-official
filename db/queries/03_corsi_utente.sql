-- Corsi assegnati a un dipendente, con filtri
-- $1 = utente_id (utente loggato)
-- $2 = stato (opzionale): 'Assegnato', 'Completato', 'Scaduto', 'Annullato'
--      'Scaduto' = assegnazione ancora 'Assegnato' con scadenza passata (calcolato)
-- $3 = categoria_id (opzionale)
-- $4 = scadenza entro la data indicata (opzionale, DATE)

SELECT
    a.assegnazione_id,
    c.titolo,
    cat.nome AS categoria,
    c.durata_ore,
    c.obbligatorio,
    a.data_assegnazione,
    a.data_scadenza,
    s.stato_effettivo AS stato,
    a.data_completamento,
    u.nome || ' ' || u.cognome AS assegnato_da
FROM assegnazioni a
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie cat ON cat.categoria_id = c.categoria_id
JOIN utenti u ON u.utente_id = a.assegnato_da
CROSS JOIN LATERAL (
    SELECT CASE
        WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
        ELSE a.stato
    END AS stato_effettivo
) s
WHERE a.utente_id = $1
    AND ($2::VARCHAR IS NULL OR s.stato_effettivo = $2::VARCHAR)
    AND ($3::INT IS NULL OR c.categoria_id = $3::INT)
    AND ($4::DATE IS NULL OR a.data_scadenza <= $4::DATE)
ORDER BY a.data_scadenza;
