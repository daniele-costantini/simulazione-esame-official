import { Routes, Route, Navigate } from 'react-router-dom'
import Protetta from './components/Protetta.jsx'
import Layout from './components/Layout.jsx'
import { useAuth } from './context/useAuth.js'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import MieiCorsi from './pages/dipendente/MieiCorsi.jsx'
import Corsi from './pages/referente/Corsi.jsx'
import Assegnazioni from './pages/referente/Assegnazioni.jsx'
import Statistiche from './pages/referente/Statistiche.jsx'

const REFERENTE = ['Referente Academy']
const DIPENDENTE = ['Dipendente']

function Home() {
  const { utente, caricamento } = useAuth()
  if (caricamento) return null
  if (!utente) return <Navigate to="/login" replace />
  return <Navigate to={utente.ruolo === 'Referente Academy' ? '/corsi' : '/miei-corsi'} replace />
}

function App() {
  return (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<Protetta><Layout /></Protetta>}>
      <Route path="/miei-corsi" element={<Protetta ruoli={DIPENDENTE}><MieiCorsi /></Protetta>} />
      <Route path="/corsi" element={<Protetta ruoli={REFERENTE}><Corsi /></Protetta>} />
      <Route path="/assegnazioni" element={<Protetta ruoli={REFERENTE}><Assegnazioni /></Protetta>} />
      <Route path="/statistiche" element={<Protetta ruoli={REFERENTE}><Statistiche /></Protetta>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
  )
}

export default App
