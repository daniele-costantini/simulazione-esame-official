import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import './Login.css';

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errore, setErrore] = useState('');
    const [invio, setInvio] = useState(false);

    async function gestisciInvio(e) {
        e.preventDefault();
        setErrore('');
        setInvio(true);
        try {
            const utente = await login(email, password);
            navigate(utente.ruolo === 'Referente Academy' ? '/corsi' : '/miei-corsi', { replace: true });
        } catch (err) {
            setErrore(err.message);
            setInvio(false);
        }
    }

    return (
        <main className="login">
            <h1>Accedi</h1>
            <form onSubmit={gestisciInvio}>
                <label>
                    Email
                    <input
                        type="email"
                        placeholder="nome@azienda.it"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </label>
                <label>
                    Password
                    <input
                        type="password"
                        placeholder="La tua password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </label>
                {errore && <p role="alert">{errore}</p>}
                <button type="submit" disabled={invio}>
                    {invio ? 'Accesso...' : 'Accedi'}
                </button>
            </form>
            <p>
                Non hai un account? <Link to="/register">Registrati</Link>
            </p>
        </main>
    );
}
