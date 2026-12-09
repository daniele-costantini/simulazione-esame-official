import { useEffect, useState } from 'react';
import { api } from '../../api';
import BadgeStato from '../../components/BadgeStato';
import Conferma from '../../components/Conferma';
import Modale from '../../components/Modale';
import { costruisciQuery, formatData, oggi } from '../../formato';

const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];

// Form per assegnare un corso a un dipendente
function FormNuova({ dipendenti, corsi, onSalvato, onAnnulla }) {
    const [utenteId, setUtenteId] = useState('');
    const [corsoId, setCorsoId] = useState('');
    const [dataScadenza, setDataScadenza] = useState('');
    const [errore, setErrore] = useState('');
    const [invio, setInvio] = useState(false);

    async function invia(e) {
        e.preventDefault();
        setErrore('');
        setInvio(true);
        try {
            await api.post('/assegnazioni-corsi', {
                utenteId: Number(utenteId),
                corsoId: Number(corsoId),
                dataScadenza,
            });
            onSalvato();
        } catch (err) {
            setErrore(err.message);
            setInvio(false);
        }
    }

    return (
        <form onSubmit={invia}>
            <label className="campo">
                Dipendente
                <select value={utenteId} onChange={(e) => setUtenteId(e.target.value)} required>
                    <option value="">Scegli un dipendente</option>
                    {dipendenti.map((d) => (
                        <option key={d.utenteId} value={d.utenteId}>{d.cognome} {d.nome}</option>
                    ))}
                </select>
            </label>
            <label className="campo">
                Corso
                <select value={corsoId} onChange={(e) => setCorsoId(e.target.value)} required>
                    <option value="">Scegli un corso</option>
                    {corsi.filter((c) => c.attivo).map((c) => (
                        <option key={c.corsoId} value={c.corsoId}>{c.titolo} ({c.categoria})</option>
                    ))}
                </select>
            </label>
            <label className="campo">
                Scadenza
                <input type="date" min={oggi()} value={dataScadenza} onChange={(e) => setDataScadenza(e.target.value)} required />
            </label>
            {errore && <p className="errore-box" role="alert">{errore}</p>}
            <div className="modale-azioni">
                <button type="button" className="btn btn-secondario" onClick={onAnnulla}>Annulla</button>
                <button type="submit" className="btn btn-primario" disabled={invio}>
                    {invio ? 'Salvataggio...' : 'Assegna'}
                </button>
            </div>
        </form>
    );
}

// Form per cambiare la scadenza di una assegnazione in corso
function FormScadenza({ assegnazione, onSalvato, onAnnulla }) {
    const [dataScadenza, setDataScadenza] = useState(assegnazione.dataScadenza.slice(0, 10));
    const [errore, setErrore] = useState('');
    const [invio, setInvio] = useState(false);

    async function invia(e) {
        e.preventDefault();
        setErrore('');
        setInvio(true);
        try {
            await api.patch(`/assegnazioni-corsi/${assegnazione.assegnazioneId}`, { dataScadenza });
            onSalvato();
        } catch (err) {
            setErrore(err.message);
            setInvio(false);
        }
    }

    return (
        <form onSubmit={invia}>
            <p>
                <strong>{assegnazione.titolo}</strong> · {assegnazione.dipendente}
            </p>
            <label className="campo">
                Nuova scadenza
                <input type="date" value={dataScadenza} onChange={(e) => setDataScadenza(e.target.value)} required />
            </label>
            {errore && <p className="errore-box" role="alert">{errore}</p>}
            <div className="modale-azioni">
                <button type="button" className="btn btn-secondario" onClick={onAnnulla}>Annulla</button>
                <button type="submit" className="btn btn-primario" disabled={invio}>
                    {invio ? 'Salvataggio...' : 'Salva'}
                </button>
            </div>
        </form>
    );
}

export default function Assegnazioni() {
    const [assegnazioni, setAssegnazioni] = useState([]);
    const [categorie, setCategorie] = useState([]);
    const [corsi, setCorsi] = useState([]);
    const [dipendenti, setDipendenti] = useState([]);
    const [filtri, setFiltri] = useState({ stato: '', categoria: '', corso: '', dipendente: '', scadenzaEntro: '' });
    const [versione, setVersione] = useState(0);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState('');
    const [modale, setModale] = useState(null); // null | { tipo: 'nuova' } | { tipo: 'scadenza', assegnazione }

    useEffect(() => {
        Promise.all([api.get('/categorie'), api.get('/corsi'), api.get('/utenti')])
            .then(([cat, cor, dip]) => {
                setCategorie(cat);
                setCorsi(cor);
                setDipendenti(dip);
            })
            .catch((err) => setErrore(err.message));
    }, []);

    useEffect(() => {
        let annullato = false;
        api.get('/assegnazioni-corsi' + costruisciQuery(filtri))
            .then((dati) => {
                if (annullato) return;
                setAssegnazioni(dati);
                setErrore('');
            })
            .catch((err) => !annullato && setErrore(err.message))
            .finally(() => !annullato && setCaricamento(false));
        return () => {
            annullato = true;
        };
    }, [filtri, versione]);

    function cambiaFiltro(e) {
        setFiltri({ ...filtri, [e.target.name]: e.target.value });
    }

    function azzeraFiltri() {
        setFiltri({ stato: '', categoria: '', corso: '', dipendente: '', scadenzaEntro: '' });
    }

    async function annulla(a) {
        setModale(null);
        setErrore('');
        try {
            await api.patch(`/assegnazioni-corsi/${a.assegnazioneId}/annulla`);
            setVersione((v) => v + 1);
        } catch (err) {
            setErrore(err.message);
        }
    }

    function salvato() {
        setModale(null);
        setVersione((v) => v + 1);
    }

    const filtriAttivi = Object.values(filtri).some((v) => v !== '');

    return (
        <>
            <div className="pagina-testa">
                <div>
                    <h1>Assegnazioni</h1>
                    <p>Chi deve seguire quali corsi, e a che punto è.</p>
                </div>
                <button className="btn btn-primario" onClick={() => setModale({ tipo: 'nuova' })}>
                    + Nuova assegnazione
                </button>
            </div>

            <div className="filtri">
                <label className="campo">
                    Stato
                    <select name="stato" value={filtri.stato} onChange={cambiaFiltro}>
                        <option value="">Tutti</option>
                        {STATI.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </label>
                <label className="campo">
                    Dipendente
                    <select name="dipendente" value={filtri.dipendente} onChange={cambiaFiltro}>
                        <option value="">Tutti</option>
                        {dipendenti.map((d) => (
                            <option key={d.utenteId} value={d.utenteId}>{d.cognome} {d.nome}</option>
                        ))}
                    </select>
                </label>
                <label className="campo">
                    Categoria
                    <select name="categoria" value={filtri.categoria} onChange={cambiaFiltro}>
                        <option value="">Tutte</option>
                        {categorie.map((c) => (
                            <option key={c.categoriaId} value={c.categoriaId}>{c.nome}</option>
                        ))}
                    </select>
                </label>
                <label className="campo">
                    Corso
                    <select name="corso" value={filtri.corso} onChange={cambiaFiltro}>
                        <option value="">Tutti</option>
                        {corsi.map((c) => (
                            <option key={c.corsoId} value={c.corsoId}>{c.titolo}</option>
                        ))}
                    </select>
                </label>
                <label className="campo">
                    Scadenza entro
                    <input type="date" name="scadenzaEntro" value={filtri.scadenzaEntro} onChange={cambiaFiltro} />
                </label>
                {filtriAttivi && (
                    <button className="btn btn-secondario" onClick={azzeraFiltri}>Azzera filtri</button>
                )}
            </div>

            {errore && <p className="errore-box" role="alert">{errore}</p>}

            {caricamento ? (
                <p className="vuoto">Caricamento...</p>
            ) : assegnazioni.length === 0 ? (
                <p className="vuoto">Nessuna assegnazione trovata.</p>
            ) : (
                <div className="tabella-wrap">
                    <table className="tabella">
                        <thead>
                            <tr>
                                <th>Dipendente</th>
                                <th>Corso</th>
                                <th>Assegnato il</th>
                                <th>Scadenza</th>
                                <th>Stato</th>
                                <th>Completato il</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {assegnazioni.map((a) => {
                                const inCorso = a.stato === 'Assegnato' || a.stato === 'Scaduto';
                                return (
                                    <tr key={a.assegnazioneId}>
                                        <td className="titolo-cella">{a.dipendente}</td>
                                        <td>
                                            <span className="titolo-cella">{a.titolo}</span>
                                            <span className="sotto">{a.categoria} · {a.durataOre} ore</span>
                                        </td>
                                        <td>{formatData(a.dataAssegnazione)}</td>
                                        <td>{formatData(a.dataScadenza)}</td>
                                        <td><BadgeStato stato={a.stato} /></td>
                                        <td>{formatData(a.dataCompletamento)}</td>
                                        <td>
                                            {inCorso && (
                                                <div className="azioni">
                                                    <button
                                                        className="btn btn-secondario btn-piccolo"
                                                        onClick={() => setModale({ tipo: 'scadenza', assegnazione: a })}
                                                    >
                                                        Scadenza
                                                    </button>
                                                    <button className="btn btn-pericolo btn-piccolo" onClick={() => setModale({ tipo: 'annulla', assegnazione: a })}>
                                                        Annulla
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {modale?.tipo === 'nuova' && (
                <Modale titolo="Nuova assegnazione" onChiudi={() => setModale(null)}>
                    <FormNuova
                        dipendenti={dipendenti}
                        corsi={corsi}
                        onSalvato={salvato}
                        onAnnulla={() => setModale(null)}
                    />
                </Modale>
            )}
            {modale?.tipo === 'annulla' && (
                <Conferma
                    titolo="Annullare l'assegnazione?"
                    messaggio={`Il corso "${modale.assegnazione.titolo}" non sarà più da seguire per ${modale.assegnazione.dipendente}. L'assegnazione resta nello storico come annullata.`}
                    etichetta="Annulla assegnazione"
                    pericolo
                    onConferma={() => annulla(modale.assegnazione)}
                    onAnnulla={() => setModale(null)}
                />
            )}
            {modale?.tipo === 'scadenza' && (
                <Modale titolo="Modifica scadenza" onChiudi={() => setModale(null)}>
                    <FormScadenza
                        assegnazione={modale.assegnazione}
                        onSalvato={salvato}
                        onAnnulla={() => setModale(null)}
                    />
                </Modale>
            )}
        </>
    );
}
