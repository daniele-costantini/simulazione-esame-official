import { useEffect, useState } from 'react';
import { api } from '../api';
import { AuthContext } from './useAuth';

// Il token di sessione sta in un cookie HttpOnly impostato dal backend: il JavaScript non lo vede
// e non può rubarlo. Nel browser non salviamo nulla: i dati dell'utente restano solo in memoria
// e, quando la pagina si apre o si ricarica, si richiedono al backend (GET /utenti/me).
export function AuthProvider({ children }) {
    const [utente, setUtente] = useState(null);
    const [caricamento, setCaricamento] = useState(true); // true finché non sappiamo se c'è una sessione

    useEffect(() => {
        // Pulizia: le versioni precedenti salvavano token e utente in localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('utente');

        let annullato = false;
        api.get('/utenti/me')
            .then((dati) => !annullato && setUtente(dati))
            .catch(() => !annullato && setUtente(null)) // nessuna sessione valida
            .finally(() => !annullato && setCaricamento(false));

        // Il backend ha risposto 401 a una richiesta (sessione scaduta): torniamo al login
        function sessioneScaduta() {
            setUtente(null);
        }
        window.addEventListener('sessione-scaduta', sessioneScaduta);

        return () => {
            annullato = true;
            window.removeEventListener('sessione-scaduta', sessioneScaduta);
        };
    }, []);

    async function login(email, password) {
        const dati = await api.post('/utenti/login', { email, password });
        setUtente(dati.utente);
        return dati.utente;
    }

    async function logout() {
        try {
            await api.post('/utenti/logout'); // il backend cancella il cookie
        } catch {
            // backend non raggiungibile: usciamo comunque dall'interfaccia
        }
        setUtente(null);
    }

    return (
        <AuthContext.Provider value={{ utente, caricamento, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}
