-- Creazione di un corso (solo referente Academy)
-- $1 = titolo, $2 = descrizione, $3 = categoria_id, $4 = durata_ore, $5 = obbligatorio
-- Il corso nasce attivo. Titolo vuoto, categoria inesistente o durata <= 0
-- violano i vincoli dello schema (errori 23514 / 23503).

INSERT INTO corsi (
    titolo,
    descrizione,
    categoria_id,
    durata_ore,
    obbligatorio
)
VALUES (
    $1,
    $2,
    $3,
    $4,
    COALESCE($5::BOOLEAN, FALSE)
)
RETURNING
    corso_id,
    titolo,
    descrizione,
    categoria_id,
    durata_ore,
    obbligatorio,
    attivo;
