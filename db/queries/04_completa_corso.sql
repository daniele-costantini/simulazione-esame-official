-- Il dipendente segna un corso assegnato come completato
-- $1 = assegnazione_id, $2 = utente_id (utente loggato)
-- Aggiorna solo assegnazioni proprie e ancora in stato 'Assegnato'.
-- Se non restituisce righe: assegnazione inesistente, non propria o già chiusa.

UPDATE assegnazioni
SET
    stato = 'Completato',
    data_completamento = CURRENT_DATE
WHERE assegnazione_id = $1
    AND utente_id = $2
    AND stato = 'Assegnato'
RETURNING
    assegnazione_id,
    stato,
    data_completamento;
