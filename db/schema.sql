DROP TABLE IF EXISTS assegnazioni;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie;
DROP TABLE IF EXISTS utenti;

CREATE TABLE utenti (
    utente_id       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome            VARCHAR(50)  NOT NULL,
    cognome         VARCHAR(50)  NOT NULL,
    email           VARCHAR(100) NOT NULL UNIQUE,
    password_hash   VARCHAR(100) NOT NULL,
    ruolo           VARCHAR(20)  NOT NULL
                    CHECK (ruolo IN ('Dipendente', 'Referente Academy'))
);

CREATE TABLE categorie (
    categoria_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome         VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE corsi (
    corso_id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo          VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione     TEXT,
    categoria_id    INT NOT NULL REFERENCES categorie(categoria_id),
    durata_ore      INT NOT NULL CHECK (durata_ore > 0),
    obbligatorio    BOOLEAN NOT NULL DEFAULT FALSE,
    attivo          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE assegnazioni (
    assegnazione_id     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    utente_id           INT NOT NULL REFERENCES utenti(utente_id),
    corso_id            INT NOT NULL REFERENCES corsi(corso_id),
    assegnato_da        INT NOT NULL REFERENCES utenti(utente_id),
    data_assegnazione   DATE NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza       DATE NOT NULL,
    stato               VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                        CHECK (stato IN ('Assegnato', 'Completato',  'Annullato')),
    data_completamento  DATE,
    CHECK (data_scadenza >= data_assegnazione),
    CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione),
    CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))
);

CREATE UNIQUE INDEX uq_assegnazione_attiva
    ON assegnazioni (utente_id, corso_id)
    WHERE stato <> 'Annullato';
    