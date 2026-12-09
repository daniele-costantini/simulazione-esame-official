-- Il referente Academy modifica la scadenza di un'assegnazione
-- $1 = assegnazione_id, $2 = nuova data_scadenza, $3 = utente_id (referente loggato)
-- Modifica solo assegnazioni in stato 'Assegnato' (anche se già scadute: allungare la scadenza le riapre).
-- Una scadenza precedente alla data di assegnazione viola il CHECK dello schema (errore 23514).
-- Se non restituisce righe: assegnazione inesistente, già chiusa o utente non referente.

UPDATE assegnazioni
SET data_scadenza = $2::DATE
WHERE assegnazione_id = $1
    AND stato = 'Assegnato'
    AND EXISTS (
        SELECT 1
        FROM utenti r
        WHERE r.utente_id = $3
            AND r.ruolo = 'Referente Academy'
    )
RETURNING
    assegnazione_id,
    utente_id,
    corso_id,
    data_assegnazione,
    data_scadenza,
    stato;
