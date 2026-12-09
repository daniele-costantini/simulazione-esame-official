-- Elenco dei corsi per il referente Academy (attivi e non attivi)
-- $1 = categoria_id (opzionale)
-- $2 = attivo (opzionale, BOOLEAN: TRUE = solo attivi, FALSE = solo non attivi, NULL = tutti)

SELECT
    c.corso_id,
    c.titolo,
    c.descrizione,
    cat.nome AS categoria,
    c.durata_ore,
    c.obbligatorio,
    c.attivo,
    COUNT(a.assegnazione_id) AS numero_assegnazioni
FROM corsi c
JOIN categorie cat ON cat.categoria_id = c.categoria_id
LEFT JOIN assegnazioni a ON a.corso_id = c.corso_id
WHERE ($1::INT IS NULL OR c.categoria_id = $1::INT)
    AND ($2::BOOLEAN IS NULL OR c.attivo = $2::BOOLEAN)
GROUP BY c.corso_id, cat.nome
ORDER BY cat.nome, c.titolo;
