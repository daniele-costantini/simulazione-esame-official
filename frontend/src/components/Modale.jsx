import { useEffect } from 'react';

// Finestra sovrapposta: si chiude con Esc o cliccando sullo sfondo.
export default function Modale({ titolo, onChiudi, children }) {
    useEffect(() => {
        function tasto(e) {
            if (e.key === 'Escape') onChiudi();
        }
        window.addEventListener('keydown', tasto);
        return () => window.removeEventListener('keydown', tasto);
    }, [onChiudi]);

    return (
        <div className="modale-sfondo" onMouseDown={(e) => e.target === e.currentTarget && onChiudi()}>
            <div className="modale" role="dialog" aria-modal="true" aria-label={titolo}>
                <h2>{titolo}</h2>
                {children}
            </div>
        </div>
    );
}
