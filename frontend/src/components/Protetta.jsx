import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

// Protegge una route: senza login rimanda a /login,
// con un ruolo non ammesso rimanda alla home.
// Uso: <Protetta ruoli={['Referente Academy']}><Corsi /></Protetta>
export default function Protetta({ ruoli, children }) {
    const { utente, caricamento } = useAuth();

    // All'apertura della pagina non sappiamo ancora se c'è una sessione: aspettiamo la risposta
    // del backend, altrimenti un utente già loggato verrebbe mandato per un attimo al login.
    if (caricamento) {
        return null;
    }

    if (!utente) {
        return <Navigate to="/login" replace />;
    }

    if (ruoli && !ruoli.includes(utente.ruolo)) {
        return <Navigate to="/" replace />;
    }

    return children;
}
