-- Riattivazione di un corso disattivato (solo referente Academy)
-- $1 = corso_id
-- Il corso torna assegnabile (vedi 05). Contrario di 13_disattiva_corso.sql.
-- Se non restituisce righe: corso inesistente o già attivo.

UPDATE corsi
SET attivo = TRUE
WHERE corso_id = $1
    AND attivo = FALSE
RETURNING
    corso_id,
    titolo,
    attivo;
