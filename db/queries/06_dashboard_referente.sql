-- Elenco di tutte le assegnazioni (referente Academy), con filtri
-- $1 = stato (opzionale): 'Assegnato', 'Completato', 'Scaduto', 'Annullato'
--      'Scaduto' = assegnazione ancora 'Assegnato' con scadenza passata (calcolato)
-- $2 = categoria_id (opzionale)
-- $3 = corso_id (opzionale)
-- $4 = utente_id del dipendente (opzionale)

SELECT
    a.assegnazione_id,
    d.utente_id,
    d.nome || ' ' || d.cognome AS dipendente,
    d.email,
    c.corso_id,
    c.titolo,
    cat.nome AS categoria,
    c.durata_ore,
    a.data_assegnazione,
    a.data_scadenza,
    s.stato_effettivo AS stato,
    a.data_completamento,
    r.nome || ' ' || r.cognome AS assegnato_da
FROM assegnazioni a
JOIN utenti d ON d.utente_id = a.utente_id
JOIN utenti r ON r.utente_id = a.assegnato_da
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie cat ON cat.categoria_id = c.categoria_id
CROSS JOIN LATERAL (
    SELECT CASE
        WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
        ELSE a.stato
    END AS stato_effettivo
) s
WHERE ($1::VARCHAR IS NULL OR s.stato_effettivo = $1::VARCHAR)
    AND ($2::INT IS NULL OR c.categoria_id = $2::INT)
    AND ($3::INT IS NULL OR a.corso_id = $3::INT)
    AND ($4::INT IS NULL OR a.utente_id = $4::INT)
ORDER BY a.data_scadenza, d.cognome, d.nome;
