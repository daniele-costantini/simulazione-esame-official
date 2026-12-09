-- Il referente Academy annulla un'assegnazione
-- $1 = assegnazione_id, $2 = utente_id (referente loggato)
-- Annulla solo assegnazioni ancora in stato 'Assegnato'.
-- Se non restituisce righe: assegnazione inesistente, già chiusa o utente non referente.

UPDATE assegnazioni
    SET stato = 'Annullato'
    WHERE assegnazione_id = $1
        AND stato = 'Assegnato'
        AND EXISTS (
            SELECT 1
            FROM utenti r
            WHERE r.utente_id = $2
                AND r.ruolo = 'Referente Academy'
        )
RETURNING
    assegnazione_id,
    utente_id,
    corso_id,
    stato;