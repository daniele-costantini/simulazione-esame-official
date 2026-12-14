import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import Conferma from './Conferma';
import '../css/layout.css';

// Cornice delle pagine riservate: barra in alto con i link del ruolo e il pulsante Esci.
// Va usata dentro <Protetta>, quindi `utente` esiste sempre.
export default function Layout() {
    const { utente, logout } = useAuth();
    const navigate = useNavigate();
    const referente = utente.ruolo === 'Referente Academy';
    const [confermaLogout, setConfermaLogout] = useState(false);

    async function esci() {
        await logout();
        navigate('/login', { replace: true });
    }

    return (
        <div className="layout">
            <header className="barra">
                <div className="barra-interno">
                    <span className="marchio">Academy</span>
                    <nav>
                        {referente ? (
                            <>
                                <NavLink to="/corsi">Corsi</NavLink>
                                <NavLink to="/assegnazioni">Assegnazioni</NavLink>
                                <NavLink to="/statistiche">Statistiche</NavLink>
                            </>
                        ) : (
                            <NavLink to="/miei-corsi">I miei corsi</NavLink>
                        )}
                    </nav>
                    <div className="barra-utente">
                        <div>
                            <strong>{utente.nome} {utente.cognome}</strong>
                            <small>{utente.ruolo}</small>
                        </div>
                        <button className="btn btn-secondario btn-piccolo" onClick={() => setConfermaLogout(true)}>Esci</button>
                    </div>
                </div>
            </header>
            <main className="pagina">
                <Outlet />
            </main>
            {confermaLogout && (
                <Conferma
                    titolo="Uscire dall'account?"
                    messaggio="Dovrai accedere di nuovo per continuare."
                    etichetta="Esci"
                    onConferma={esci}
                    onAnnulla={() => setConfermaLogout(false)}
                />
            )}
        </div>
    );
}
