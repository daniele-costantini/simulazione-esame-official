import { useEffect, useState } from 'react';
import { api } from '../../api';
import Conferma from '../../components/Conferma';
import Modale from '../../components/Modale';
import { costruisciQuery } from '../../formato';

const VUOTO = { titolo: '', descrizione: '', categoriaId: '', durataOre: '', obbligatorio: false };

function FormCorso({ corso, categorie, onSalvato, onAnnulla }) {
    const [form, setForm] = useState(
        corso
            ? {
                  titolo: corso.titolo,
                  descrizione: corso.descrizione ?? '',
                  categoriaId: String(corso.categoriaId),
                  durataOre: String(corso.durataOre),
                  obbligatorio: corso.obbligatorio,
              }
            : VUOTO
    );
    const [errore, setErrore] = useState('');
    const [invio, setInvio] = useState(false);

    function cambia(e) {
        const { name, type, value, checked } = e.target;
        setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    }

    async function invia(e) {
        e.preventDefault();
        setErrore('');
        setInvio(true);
        const corpo = {
            titolo: form.titolo,
            descrizione: form.descrizione,
            categoriaId: Number(form.categoriaId),
            durataOre: Number(form.durataOre),
            obbligatorio: form.obbligatorio,
        };
        try {
            if (corso) await api.put(`/corsi/${corso.corsoId}`, corpo);
            else await api.post('/corsi', corpo);
            onSalvato();
        } catch (err) {
            setErrore(err.message);
            setInvio(false);
        }
    }

    return (
        <form onSubmit={invia}>
            <label className="campo">
                Titolo
                <input name="titolo" value={form.titolo} onChange={cambia} maxLength={150} required />
            </label>
            <label className="campo">
                Descrizione
                <textarea name="descrizione" value={form.descrizione} onChange={cambia} />
            </label>
            <label className="campo">
                Categoria
                <select name="categoriaId" value={form.categoriaId} onChange={cambia} required>
                    <option value="">Scegli una categoria</option>
                    {categorie.map((c) => (
                        <option key={c.categoriaId} value={c.categoriaId}>{c.nome}</option>
                    ))}
                </select>
            </label>
            <label className="campo">
                Durata (ore)
                <input
                    name="durataOre"
                    type="number"
                    min="1"
                    step="1"
                    value={form.durataOre}
                    onChange={cambia}
                    required
                />
            </label>
            <label className="campo campo-check">
                <input name="obbligatorio" type="checkbox" checked={form.obbligatorio} onChange={cambia} />
                Corso obbligatorio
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

export default function Corsi() {
    const [corsi, setCorsi] = useState([]);
    const [categorie, setCategorie] = useState([]);
    const [categoria, setCategoria] = useState('');
    const [attivo, setAttivo] = useState('');
    const [versione, setVersione] = useState(0);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState('');
    const [modale, setModale] = useState(null); // null oppure { corso: oggetto | null }
    const [conferma, setConferma] = useState(null); // null oppure { tipo: 'elimina' | 'disattiva', corso }

    useEffect(() => {
        api.get('/categorie').then(setCategorie).catch((err) => setErrore(err.message));
    }, []);

    useEffect(() => {
        let annullato = false;
        api.get('/corsi' + costruisciQuery({ categoria, attivo }))
            .then((dati) => {
                if (annullato) return;
                setCorsi(dati);
                setErrore('');
            })
            .catch((err) => !annullato && setErrore(err.message))
            .finally(() => !annullato && setCaricamento(false));
        return () => {
            annullato = true;
        };
    }, [categoria, attivo, versione]);

    async function esegui(azione) {
        setErrore('');
        try {
            await azione();
            setVersione((v) => v + 1);
        } catch (err) {
            setErrore(err.message);
        }
    }

    // Esegue l'azione scelta nel popup di conferma, poi lo chiude
    async function confermaAzione() {
        const { tipo, corso } = conferma;
        setConferma(null);
        if (tipo === 'elimina') await esegui(() => api.delete(`/corsi/${corso.corsoId}`));
        else await esegui(() => api.patch(`/corsi/${corso.corsoId}/disattiva`));
    }

    function salvato() {
        setModale(null);
        setVersione((v) => v + 1);
    }

    return (
        <>
            <div className="pagina-testa">
                <div>
                    <h1>Corsi</h1>
                    <p>Il catalogo dei corsi dell'Academy.</p>
                </div>
                <button className="btn btn-primario" onClick={() => setModale({ corso: null })}>
                    + Nuovo corso
                </button>
            </div>

            <div className="filtri">
                <label className="campo">
                    Categoria
                    <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                        <option value="">Tutte</option>
                        {categorie.map((c) => (
                            <option key={c.categoriaId} value={c.categoriaId}>{c.nome}</option>
                        ))}
                    </select>
                </label>
                <label className="campo">
                    Stato
                    <select value={attivo} onChange={(e) => setAttivo(e.target.value)}>
                        <option value="">Tutti</option>
                        <option value="true">Attivi</option>
                        <option value="false">Disattivati</option>
                    </select>
                </label>
            </div>

            {errore && <p className="errore-box" role="alert">{errore}</p>}

            {caricamento ? (
                <p className="vuoto">Caricamento...</p>
            ) : corsi.length === 0 ? (
                <p className="vuoto">Nessun corso trovato.</p>
            ) : (
                <div className="tabella-wrap">
                    <table className="tabella">
                        <thead>
                            <tr>
                                <th>Corso</th>
                                <th>Categoria</th>
                                <th className="num">Ore</th>
                                <th>Stato</th>
                                <th className="num">Assegnazioni</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {corsi.map((c) => (
                                <tr key={c.corsoId}>
                                    <td>
                                        <span className="titolo-cella">{c.titolo}</span>
                                        {c.descrizione && <span className="sotto">{c.descrizione}</span>}
                                    </td>
                                    <td>{c.categoria}</td>
                                    <td className="num">{c.durataOre}</td>
                                    <td>
                                        <span className={`badge ${c.attivo ? 'badge-attivo' : 'badge-disattivato'}`}>
                                            {c.attivo ? 'Attivo' : 'Disattivato'}
                                        </span>{' '}
                                        {c.obbligatorio && <span className="badge badge-obbligatorio">Obbligatorio</span>}
                                    </td>
                                    <td className="num">{c.numeroAssegnazioni}</td>
                                    <td>
                                        <div className="azioni">
                                            <button className="btn btn-secondario btn-piccolo" onClick={() => setModale({ corso: c })}>
                                                Modifica
                                            </button>
                                            {c.attivo ? (
                                                <button className="btn btn-secondario btn-piccolo" onClick={() => setConferma({ tipo: 'disattiva', corso: c })}>
                                                    Disattiva
                                                </button>
                                            ) : (
                                                <button
                                                    className="btn btn-secondario btn-piccolo"
                                                    onClick={() => esegui(() => api.patch(`/corsi/${c.corsoId}/riattiva`))}
                                                >
                                                    Riattiva
                                                </button>
                                            )}
                                            <button className="btn btn-pericolo btn-piccolo" onClick={() => setConferma({ tipo: 'elimina', corso: c })}>
                                                Elimina
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {modale && (
                <Modale titolo={modale.corso ? 'Modifica corso' : 'Nuovo corso'} onChiudi={() => setModale(null)}>
                    <FormCorso
                        corso={modale.corso}
                        categorie={categorie}
                        onSalvato={salvato}
                        onAnnulla={() => setModale(null)}
                    />
                </Modale>
            )}

            {conferma && (
                <Conferma
                    titolo={conferma.tipo === 'elimina' ? 'Eliminare il corso?' : 'Disattivare il corso?'}
                    messaggio={
                        conferma.tipo === 'elimina'
                            ? `Il corso "${conferma.corso.titolo}" verrà eliminato definitivamente. L'operazione non si può annullare.`
                            : `Il corso "${conferma.corso.titolo}" non potrà più essere assegnato. Le assegnazioni già esistenti restano.`
                    }
                    etichetta={conferma.tipo === 'elimina' ? 'Elimina' : 'Disattiva'}
                    pericolo={conferma.tipo === 'elimina'}
                    onConferma={confermaAzione}
                    onAnnulla={() => setConferma(null)}
                />
            )}
        </>
    );
}
