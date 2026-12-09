import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import './Register.css';

export default function Register() {
    const navigate = useNavigate();

    const [form, setForm] = useState({ nome: '', cognome: '', email: '', password: '' });
    const [errore, setErrore] = useState('');
    const [invio, setInvio] = useState(false);

    function cambia(e) {
        setForm({ ...form, [e.target.name]: e.target.value });
    }

    async function gestisciInvio(e) {
        e.preventDefault();
        setErrore('');
        setInvio(true);
        try {
            await api.post('/utenti/register', form);
            navigate('/login', { replace: true });
        } catch (err) {
            setErrore(err.message);
            setInvio(false);
        }
    }

    return (
        <main className="register">
            <h1>Registrati</h1>
            <form onSubmit={gestisciInvio}>
                <label>
                    Nome
                    <input name="nome" placeholder="Mario" value={form.nome} onChange={cambia} required />
                </label>
                <label>
                    Cognome
                    <input name="cognome" placeholder="Rossi" value={form.cognome} onChange={cambia} required />
                </label>
                <label>
                    Email
                    <input name="email" placeholder="nome@azienda.it" type="email" value={form.email} onChange={cambia} required />
                </label>
                <label>
                    Password
                    <input name="password" placeholder="Scegli una password" type="password" value={form.password} onChange={cambia} required />
                </label>
                {errore && <p role="alert">{errore}</p>}
                <button type="submit" disabled={invio}>
                    {invio ? 'Registrazione...' : 'Registrati'}
                </button>
            </form>
            <p>
                Hai già un account? <Link to="/login">Accedi</Link>
            </p>
        </main>
    );
}
