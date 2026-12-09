-- Elenco dei dipendenti (solo referente Academy)
-- $1 = ricerca (opzionale): testo cercato in nome, cognome o email

SELECT
    u.utente_id,
    u.nome,
    u.cognome,
    u.email
FROM utenti u
WHERE u.ruolo = 'Dipendente'
    AND (
        $1::VARCHAR IS NULL
        OR u.nome ILIKE '%' || $1::VARCHAR || '%'
        OR u.cognome ILIKE '%' || $1::VARCHAR || '%'
        OR u.email ILIKE '%' || $1::VARCHAR || '%'
    )
ORDER BY u.cognome, u.nome;
