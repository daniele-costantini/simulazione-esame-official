-- Eliminazione di un corso (solo referente Academy)
-- $1 = corso_id
-- Un corso con assegnazioni collegate (anche annullate o completate) non si elimina.
-- Se non restituisce righe: corso inesistente oppure con assegnazioni collegate
-- (in quel caso proporre la disattivazione, vedi 13_disattiva_corso.sql).

DELETE FROM corsi
WHERE corso_id = $1
    AND NOT EXISTS (
        SELECT 1
        FROM assegnazioni a
        WHERE a.corso_id = $1
    )
RETURNING corso_id;
