// Etichetta colorata per lo stato di una assegnazione (Assegnato, Completato, Scaduto, Annullato)
export default function BadgeStato({ stato }) {
    return <span className={`badge badge-${stato.toLowerCase()}`}>{stato}</span>;
}
