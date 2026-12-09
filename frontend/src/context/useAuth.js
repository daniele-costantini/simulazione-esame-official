import { createContext, useContext } from 'react';

// Il contesto e l'hook stanno in un file a parte rispetto ad AuthProvider (Auth.jsx):
// un file che esporta componenti non deve esportare altro, altrimenti il fast refresh non funziona.
export const AuthContext = createContext(null);

export function useAuth() {
    return useContext(AuthContext);
}
