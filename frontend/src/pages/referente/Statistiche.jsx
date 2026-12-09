import { useEffect, useState } from 'react';
import { api } from '../../api';
import { costruisciQuery, formatMese } from '../../formato';

const FILTRI_VUOTI = { mese: '', categoria: '', dipendente: '', da: '', a: '' };

export default function Statistiche() {
    const [righe, setRighe] = useState([]);
    const [categorie, setCategorie] = useState([]);
    const [dipendenti, setDipendenti] = useState([]);
    const [filtri, setFiltri] = useState(FILTRI_VUOTI);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState('');

    useEffect(() => {
        Promise.all([api.get('/categorie'), api.get('/utenti')])
            .then(([cat, dip]) => {
                setCategorie(cat);
                setDipendenti(dip);
            })
            .catch((err) => setErrore(err.message));
    }, []);

    useEffect(() => {
        let annullato = false;
        api.get('/statistiche/academy' + costruisciQuery(filtri))
            .then((dati) => {
                if (annullato) return;
                setRighe(dati);
                setErrore('');
            })
            .catch((err) => !annullato && setErrore(err.message))
            .finally(() => !annullato && setCaricamento(false));
        return () => {
            annullato = true;
        };
    }, [filtri]);

    function cambiaFiltro(e) {
        setFiltri({ ...filtri, [e.target.name]: e.target.value });
    }

    const totaleAssegnazioni = righe.reduce((somma, r) => somma + r.numeroAssegnazioni, 0);
    const totaleCompletamenti = righe.reduce((somma, r) => somma + r.numeroCompletamenti, 0);
    const percentualeTotale = totaleAssegnazioni
        ? Math.round((100 * totaleCompletamenti) / totaleAssegnazioni)
        : 0;

    const filtriAttivi = Object.values(filtri).some((v) => v !== '');

    return (
        <>
            <div className="pagina-testa">
                <div>
                    <h1>Statistiche</h1>
                    <p>Avanzamento dei corsi per mese e categoria. Le assegnazioni annullate non sono conteggiate.</p>
                </div>
            </div>

            <div className="filtri">
                <label className="campo">
                    Mese
                    <input type="month" name="mese" value={filtri.mese} onChange={cambiaFiltro} />
                </label>
                <label className="campo">
                    Categoria
                    <select name="categoria" value={filtri.categoria} onChange={cambiaFiltro}>
                        <option value="">Tutte</option>
                        {categorie.map((c) => (
                            <option key={c.categoriaId} value={c.nome}>{c.nome}</option>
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
                    Dal
                    <input type="date" name="da" value={filtri.da} onChange={cambiaFiltro} />
                </label>
                <label className="campo">
                    Al
                    <input type="date" name="a" value={filtri.a} onChange={cambiaFiltro} />
                </label>
                {filtriAttivi && (
                    <button className="btn btn-secondario" onClick={() => setFiltri(FILTRI_VUOTI)}>
                        Azzera filtri
                    </button>
                )}
            </div>

            {errore && <p className="errore-box" role="alert">{errore}</p>}

            {caricamento ? (
                <p className="vuoto">Caricamento...</p>
            ) : righe.length === 0 ? (
                <p className="vuoto">Nessun dato per i filtri scelti.</p>
            ) : (
                <>
                    <div className="riepilogo">
                        <div className="scheda">
                            <span className="valore">{totaleAssegnazioni}</span>
                            <span className="etichetta">Assegnazioni</span>
                        </div>
                        <div className="scheda">
                            <span className="valore">{totaleCompletamenti}</span>
                            <span className="etichetta">Completamenti</span>
                        </div>
                        <div className="scheda">
                            <span className="valore">{percentualeTotale}%</span>
                            <span className="etichetta">Completamento complessivo</span>
                        </div>
                    </div>

                    <div className="tabella-wrap">
                        <table className="tabella">
                            <thead>
                                <tr>
                                    <th>Mese</th>
                                    <th>Categoria</th>
                                    <th className="num">Assegnazioni</th>
                                    <th className="num">Completamenti</th>
                                    <th>Completamento</th>
                                </tr>
                            </thead>
                            <tbody>
                                {righe.map((r) => (
                                    <tr key={`${r.mese}-${r.categoria}`}>
                                        <td className="titolo-cella">{formatMese(r.mese)}</td>
                                        <td>{r.categoria}</td>
                                        <td className="num">{r.numeroAssegnazioni}</td>
                                        <td className="num">{r.numeroCompletamenti}</td>
                                        <td>
                                            <div className="barra-perc">
                                                <div className="pista">
                                                    <div
                                                        className="riempimento"
                                                        style={{ width: `${r.percentualeCompletamento}%` }}
                                                    />
                                                </div>
                                                <span>{r.percentualeCompletamento}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </>
    );
}
