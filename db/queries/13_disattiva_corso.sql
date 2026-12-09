-- Disattivazione di un corso (solo referente Academy)
-- $1 = corso_id
-- Un corso non attivo non può essere usato per nuove assegnazioni (vedi 05).
-- Le assegnazioni già esistenti non vengono toccate.
-- Se non restituisce righe: corso inesistente o già disattivato.

UPDATE corsi
SET attivo = FALSE
WHERE corso_id = $1
    AND attivo = TRUE
RETURNING
    corso_id,
    titolo,
    attivo;
