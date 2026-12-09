-- Dettaglio di un'assegnazione
-- $1 = assegnazione_id, $2 = utente_id (utente loggato)
-- Un dipendente vede solo le proprie assegnazioni; un referente le vede tutte.
-- Se non restituisce righe: assegnazione inesistente o non accessibile all'utente.

SELECT
    a.assegnazione_id,
    d.utente_id,
    d.nome || ' ' || d.cognome AS dipendente,
    c.corso_id,
    c.titolo,
    c.descrizione,
    cat.nome AS categoria,
    c.durata_ore,
    c.obbligatorio,
    a.data_assegnazione,
    a.data_scadenza,
    CASE
        WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
        ELSE a.stato
    END AS stato,
    a.data_completamento,
    r.nome || ' ' || r.cognome AS assegnato_da
FROM assegnazioni a
JOIN utenti d ON d.utente_id = a.utente_id
JOIN utenti r ON r.utente_id = a.assegnato_da
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie cat ON cat.categoria_id = c.categoria_id
WHERE a.assegnazione_id = $1
    AND (
        a.utente_id = $2
        OR EXISTS (
            SELECT 1
            FROM utenti x
            WHERE x.utente_id = $2
                AND x.ruolo = 'Referente Academy'
        )
    );
