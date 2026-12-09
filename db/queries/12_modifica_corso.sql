-- Modifica di un corso (solo referente Academy)
-- $1 = corso_id, $2 = titolo, $3 = descrizione, $4 = categoria_id, $5 = durata_ore, $6 = obbligatorio
-- Non cambia lo stato attivo/non attivo (vedi 13_disattiva_corso.sql).
-- Se non restituisce righe: corso inesistente.

UPDATE corsi
SET
    titolo = $2,
    descrizione = $3,
    categoria_id = $4,
    durata_ore = $5,
    obbligatorio = COALESCE($6::BOOLEAN, FALSE)
WHERE corso_id = $1
RETURNING
    corso_id,
    titolo,
    descrizione,
    categoria_id,
    durata_ore,
    obbligatorio,
    attivo;
