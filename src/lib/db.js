import mysql from "mysql2/promise";

const globalForDb = globalThis;

const pool =
  globalForDb.dbPool ||
  mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3310),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    dateStrings: true,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.dbPool = pool;
}

export default pool;