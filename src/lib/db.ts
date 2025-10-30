// src/lib/db.ts
import mysql from 'mysql2/promise';

let pool: mysql.Pool | null = null;

export function getPool() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'myappdb',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
  return pool;
}

/**
 * Convenience to get a raw connection (useful for transactions)
 */
export async function getConnection() {
  const p = getPool();
  return await p.getConnection();
}

/**
 * Simple query helper that returns rows.
 */
export async function query<T = any>(sql: string, params?: any[]) {
  const p = getPool();
  const [rows] = await p.execute(sql, params);
  return rows as unknown as T[];
}
