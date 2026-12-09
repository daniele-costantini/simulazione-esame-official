const { Pool, types } = require('pg');

// Le colonne DATE restano stringhe "YYYY-MM-DD" (altrimenti diventano Date JS con slittamento di fuso)
types.setTypeParser(1082, (v) => v);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Database online richiede la connessione cifrata (DB_SSL=true); in locale resta spenta.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

module.exports = pool;
