const path = require('path');

// Carica il .env che sta accanto a server.js, da qualunque cartella parta il server.
// Se il file non c'è (variabili già impostate dal sistema) si va avanti senza errori.
// Va fatto prima di caricare l'app, perché db.js legge le variabili appena viene importato.
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch {}

const app = require('./src/app');

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API in ascolto su http://localhost:${port}`));
