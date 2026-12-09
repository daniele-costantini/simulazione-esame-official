import { createContext, useContext, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [utente, setUtente] = useState(() => {
        const salvato = localStorage.getItem('utente');
        return salvato ? JSON.parse(salvato) : null;
    });

    async function login(email, password) {
        const dati = await api.post('/utenti/login', { email, password });
        localStorage.setItem('token', dati.token);
        localStorage.setItem('utente', JSON.stringify(dati.utente));
        setUtente(dati.utente);
        return dati.utente;
    }

    function logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('utente');
        setUtente(null);
    }

    return (
        <AuthContext.Provider value={{ utente, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}