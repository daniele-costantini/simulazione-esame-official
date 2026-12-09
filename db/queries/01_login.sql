SELECT 
    utente_id,
    nome,
    cognome,
    email,
    ruolo
FROM utenti WHERE email = $1
    AND password_hash = crypt($2, password_hash);