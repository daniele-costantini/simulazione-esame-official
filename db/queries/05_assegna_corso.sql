-- Il referente Academy assegna un corso a un dipendente
-- $1 = utente_id (dipendente), $2 = corso_id, $3 = assegnato_da (referente loggato), $4 = data_scadenza
-- Assegna solo a utenti con ruolo 'Dipendente' e solo corsi attivi.
-- Se esiste già un'assegnazione non annullata dello stesso corso, scatta l'indice
-- uq_assegnazione_attiva (errore 23505).

INSERT INTO assegnazioni (
    utente_id,
    corso_id,
    assegnato_da,
    data_scadenza
)
SELECT
    u.utente_id,
    c.corso_id,
    $3::INT,
    $4::DATE
FROM utenti u
CROSS JOIN corsi c
WHERE u.utente_id = $1
    AND u.ruolo = 'Dipendente'
    AND c.corso_id = $2
    AND c.attivo = TRUE
    AND EXISTS (
        SELECT 1
        FROM utenti r
        WHERE r.utente_id = $3
            AND r.ruolo = 'Referente Academy'
    )
RETURNING
    assegnazione_id,
    utente_id,
    corso_id,
    data_assegnazione,
    data_scadenza,
    stato;