-- Registrazione di un nuovo dipendente
-- $1 = nome, $2 = cognome, $3 = email, $4 = password in chiaro
-- Il ruolo è fissato a 'Dipendente': un Referente Academy non può auto-registrarsi.

INSERT INTO utenti (
    nome,
    cognome,
    email,
    password_hash,
    ruolo
)
VALUES (
    $1,
    $2,
    $3,
    crypt($4, gen_salt('bf')),
    'Dipendente'
)
RETURNING
    utente_id,
    nome,
    cognome,
    email,
    ruolo;
