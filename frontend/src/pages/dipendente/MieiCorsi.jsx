import { useEffect, useState } from 'react';
import { api } from '../../api';
import BadgeStato from '../../components/BadgeStato';
import Conferma from '../../components/Conferma';
import { formatData } from '../../formato';

const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];

export default function MieiCorsi() {
    const [assegnazioni, setAssegnazioni] = useState([]);
    const [stato, setStato] = useState('');
    const [versione, setVersione] = useState(0);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState('');
    const [inCorso, setInCorso] = useState(null); // id dell'assegnazione che si sta completando
    const [conferma, setConferma] = useState(null); // assegnazione in attesa di conferma, oppure null

    // Si caricano sempre tutte le assegnazioni dell'utente (il backend restituisce solo le sue):
    // il filtro per stato è applicato qui sotto, così il riepilogo non cambia quando si filtra.
    useEffect(() => {
        let annullato = false;
        api.get('/assegnazioni-corsi')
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
    }, [versione]);

    const visibili = stato ? assegnazioni.filter((a) => a.stato === stato) : assegnazioni;

    // Riepilogo personale. Le assegnazioni annullate non contano: non sono più da seguire.
    const attive = assegnazioni.filter((a) => a.stato !== 'Annullato');
    const completati = attive.filter((a) => a.stato === 'Completato').length;
    const scaduti = attive.filter((a) => a.stato === 'Scaduto').length;
    const riepilogo = {
        totale: attive.length,
        completati,
        daCompletare: attive.length - completati, // ancora da fare: in corso o scaduti
        scaduti,
        percentuale: attive.length ? Math.round((100 * completati) / attive.length) : 0,
    };

    async function completa(id) {
        setErrore('');
        setInCorso(id);
        try {
            await api.patch(`/assegnazioni-corsi/${id}/completa`);
            setVersione((v) => v + 1);
        } catch (err) {
            setErrore(err.message);
        } finally {
            setInCorso(null);
        }
    }

    // Esegue il completamento dopo la conferma nel popup, poi lo chiude
    async function confermaCompleta() {
        const { assegnazioneId } = conferma;
        setConferma(null);
        await completa(assegnazioneId);
    }

    return (
        <>
            <div className="pagina-testa">
                <div>
                    <h1>I miei corsi</h1>
                    <p>I corsi che ti sono stati assegnati, con le relative scadenze.</p>
                </div>
            </div>

            {!caricamento && riepilogo.totale > 0 && (
                <div className="riepilogo">
                    <div className="scheda">
                        <span className="valore">{riepilogo.totale}</span>
                        <span className="etichetta">Corsi assegnati</span>
                    </div>
                    <div className="scheda">
                        <span className="valore">{riepilogo.completati}</span>
                        <span className="etichetta">Completati</span>
                    </div>
                    <div className="scheda">
                        <span className="valore">{riepilogo.daCompletare}</span>
                        <span className="etichetta">
                            Da completare
                            {riepilogo.scaduti > 0
                                ? ` (di cui ${riepilogo.scaduti} ${riepilogo.scaduti === 1 ? 'scaduto' : 'scaduti'})`
                                : ''}
                        </span>
                    </div>
                    <div className="scheda">
                        <span className="valore">{riepilogo.percentuale}%</span>
                        <span className="etichetta">Completamento</span>
                    </div>
                </div>
            )}

            <div className="filtri">
                <label className="campo">
                    Stato
                    <select value={stato} onChange={(e) => setStato(e.target.value)}>
                        <option value="">Tutti</option>
                        {STATI.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </label>
            </div>

            {errore && <p className="errore-box" role="alert">{errore}</p>}

            {caricamento ? (
                <p className="vuoto">Caricamento...</p>
            ) : visibili.length === 0 ? (
                <p className="vuoto">Nessun corso da mostrare.</p>
            ) : (
                <div className="griglia-schede">
                    {visibili.map((a) => {
                        const completabile = a.stato === 'Assegnato' || a.stato === 'Scaduto';
                        return (
                            <article
                                key={a.assegnazioneId}
                                className={`scheda${a.stato === 'Scaduto' ? ' scaduta' : ''}`}
                            >
                                <div className="scheda-testa">
                                    <h3>{a.titolo}</h3>
                                    <BadgeStato stato={a.stato} />
                                </div>
                                <dl>
                                    <dt>Categoria</dt>
                                    <dd>{a.categoria}</dd>
                                    <dt>Durata</dt>
                                    <dd>{a.durataOre} ore</dd>
                                    <dt>Assegnato il</dt>
                                    <dd>{formatData(a.dataAssegnazione)}</dd>
                                    <dt>Scadenza</dt>
                                    <dd>{formatData(a.dataScadenza)}</dd>
                                    {a.dataCompletamento && (
                                        <>
                                            <dt>Completato il</dt>
                                            <dd>{formatData(a.dataCompletamento)}</dd>
                                        </>
                                    )}
                                    <dt>Assegnato da</dt>
                                    <dd>{a.assegnatoDa}</dd>
                                </dl>
                                <div className="scheda-piede">
                                    {a.obbligatorio ? (
                                        <span className="badge badge-obbligatorio">Obbligatorio</span>
                                    ) : (
                                        <span />
                                    )}
                                    {completabile && (
                                        <button
                                            className="btn btn-successo btn-piccolo"
                                            disabled={inCorso === a.assegnazioneId}
                                            onClick={() => setConferma(a)}
                                        >
                                            {inCorso === a.assegnazioneId ? 'Salvataggio...' : 'Segna come completato'}
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {conferma && (
                <Conferma
                    titolo="Segnare il corso come completato?"
                    messaggio={`Confermi di aver completato "${conferma.titolo}"? L'operazione non si può annullare.`}
                    etichetta="Sì, completato"
                    onConferma={confermaCompleta}
                    onAnnulla={() => setConferma(null)}
                />
            )}
        </>
    );
}
