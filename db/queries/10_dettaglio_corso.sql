-- Dettaglio di un corso
-- $1 = corso_id

SELECT
    c.corso_id,
    c.titolo,
    c.descrizione,
    c.categoria_id,
    cat.nome AS categoria,
    c.durata_ore,
    c.obbligatorio,
    c.attivo
FROM corsi c
JOIN categorie cat ON cat.categoria_id = c.categoria_id
WHERE c.corso_id = $1;
