CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
('Laura',   'Bianchi',  'laura.bianchi@azienda.it',  crypt('academy01', gen_salt('bf')), 'Referente Academy'),
('Mario',   'Rossi',    'mario.rossi@azienda.it',    crypt('academy02', gen_salt('bf')), 'Referente Academy'),
('Giulia',  'Verdi',    'giulia.verdi@azienda.it',   crypt('academy03', gen_salt('bf')), 'Dipendente'),
('Andrea',  'Neri',     'andrea.neri@azienda.it',    crypt('academy04', gen_salt('bf')), 'Dipendente'),
('Sara',    'Gallo',    'sara.gallo@azienda.it',     crypt('academy05', gen_salt('bf')), 'Dipendente'),
('Luca',    'Ferrari',  'luca.ferrari@azienda.it',   crypt('academy06', gen_salt('bf')), 'Dipendente'),
('Elena',   'Romano',   'elena.romano@azienda.it',   crypt('academy07', gen_salt('bf')), 'Dipendente');

INSERT INTO categorie (nome) VALUES
('Sicurezza'),
('Informatica'),
('Soft skills'),
('Compliance'),
('Lingue');

INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo) VALUES
('Sicurezza sul lavoro - base',      'Formazione generale obbligatoria D.Lgs. 81/08',      1,  4, TRUE,  TRUE),
('Antincendio',                      'Gestione delle emergenze e uso degli estintori',      1,  8, TRUE,  TRUE),
('Primo soccorso',                   'Nozioni di primo soccorso aziendale',                 1, 12, FALSE, TRUE),
('Introduzione a SQL',               'Basi di dati relazionali e query',                    2, 16, FALSE, TRUE),
('Cybersecurity awareness',          'Phishing, password e buone pratiche',                 2,  3, TRUE,  TRUE),
('Excel avanzato',                   'Tabelle pivot, formule e analisi dati',               2, 10, FALSE, TRUE),
('Comunicazione efficace',           'Tecniche di comunicazione in team',                   3,  6, FALSE, TRUE),
('Gestione del tempo',               'Priorità, pianificazione e produttività',             3,  4, FALSE, TRUE),
('GDPR e privacy',                   'Trattamento dei dati personali',                      4,  5, TRUE,  TRUE),
('Inglese business',                 'Inglese per la comunicazione professionale',          5, 30, FALSE, FALSE);

-- utenti: 1-2 referenti, 3-7 dipendenti
INSERT INTO assegnazioni
    (utente_id, corso_id, assegnato_da, data_assegnazione, data_scadenza, stato, data_completamento) VALUES
-- Giulia Verdi (3)
(3, 1, 1, '2026-10-01', '2026-11-15', 'Completato', '2026-10-20'),
(3, 5, 1, '2026-11-10', '2026-12-31', 'Assegnato',  NULL),
(3, 9, 2, '2026-11-20', '2027-01-31', 'Assegnato',  NULL),
-- Andrea Neri (4)
(4, 1, 1, '2026-10-01', '2026-11-15', 'Assegnato',  NULL),   -- scaduto
(4, 4, 2, '2026-11-01', '2027-02-28', 'Completato', '2026-12-01'),
(4, 7, 1, '2026-11-15', '2027-01-15', 'Annullato',  NULL),
-- Sara Gallo (5)
(5, 2, 1, '2026-09-15', '2026-11-30', 'Assegnato',  NULL),   -- scaduto
(5, 5, 1, '2026-11-10', '2026-12-31', 'Completato', '2026-11-25'),
(5, 8, 2, '2026-12-01', '2027-03-31', 'Assegnato',  NULL),
-- Luca Ferrari (6)
(6, 3, 2, '2026-10-20', '2027-01-20', 'Assegnato',  NULL),
(6, 6, 1, '2026-11-05', '2027-02-15', 'Assegnato',  NULL),
(6, 9, 1, '2026-10-01', '2026-12-15', 'Completato', '2026-12-05'),
-- Elena Romano (7)
(7, 1, 2, '2026-11-01', '2026-12-20', 'Assegnato',  NULL),
(7, 4, 1, '2026-11-12', '2027-01-31', 'Assegnato',  NULL),
(7, 7, 2, '2026-10-10', '2026-11-30', 'Completato', '2026-11-18'),
(7, 5, 1, '2026-12-01', '2027-02-28', 'Annullato',  NULL);
