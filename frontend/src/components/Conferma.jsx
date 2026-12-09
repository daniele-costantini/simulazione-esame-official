import { useState } from 'react';
import Modale from './Modale';

// Popup di conferma per azioni delicate (elimina, annulla, logout...).
// onConferma può essere async: il pulsante resta bloccato finché non finisce.
export default function Conferma({
    titolo,
    messaggio,
    etichetta = 'Conferma',
    pericolo = false,
    onConferma,
    onAnnulla,
}) {
    const [invio, setInvio] = useState(false);

    async function conferma() {
        setInvio(true);
        try {
            await onConferma();
        } finally {
            setInvio(false);
        }
    }

    return (
        <Modale titolo={titolo} onChiudi={onAnnulla}>
            <p className="conferma-testo">{messaggio}</p>
            <div className="modale-azioni">
                <button type="button" className="btn btn-secondario" onClick={onAnnulla} disabled={invio}>
                    Annulla
                </button>
                <button
                    type="button"
                    className={`btn ${pericolo ? 'btn-pericolo-pieno' : 'btn-primario'}`}
                    onClick={conferma}
                    disabled={invio}
                    autoFocus
                >
                    {etichetta}
                </button>
            </div>
        </Modale>
    );
}
