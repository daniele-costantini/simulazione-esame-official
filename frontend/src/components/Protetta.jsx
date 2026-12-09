import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/Auth';

// Protegge una route: senza login rimanda a /login,
// con un ruolo non ammesso rimanda alla home.
// Uso: <Protetta ruoli={['Referente Academy']}><Corsi /></Protetta>
export default function Protetta({ ruoli, children }) {
    const { utente } = useAuth();

    if (!utente) {
        return <Navigate to="/login" replace />;
    }

    if (ruoli && !ruoli.includes(utente.ruolo)) {
        return <Navigate to="/" replace />;
    }

    return children;
}
