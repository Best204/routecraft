import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";

const poolKey = Symbol.for("07_rbac_mysql.pool");

export function getDb() {
  const required = ["DB_HOST", "DB_USERNAME", "DB_PASSWORD", "DB_DATABASE"];
  const missing = required.filter(
    (key) => process.env[key] === undefined || (key !== "DB_PASSWORD" && !process.env[key]),
  );
  const port = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;
  const sslMode = process.env.DB_SSL?.toLowerCase();

  if (missing.length > 0) {
    throw new Error(`Missing database configuration: ${missing.join(", ")}`);
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT must be a valid TCP port");
  }
  if (sslMode && !["true", "false"].includes(sslMode)) {
    throw new Error("DB_SSL must be true or false");
  }
  if (process.env.DB_SSL_CA && sslMode !== "true") {
    throw new Error("DB_SSL_CA requires DB_SSL=true");
  }

  if (!globalThis[poolKey]) {
    globalThis[poolKey] = mysql.createPool({
      host: process.env.DB_HOST,
      port,
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: "utf8mb4",
      ...(sslMode === "true"
        ? {
            ssl: {
              rejectUnauthorized: true,
              ...(process.env.DB_SSL_CA ? { ca: readFileSync(process.env.DB_SSL_CA) } : {}),
            },
          }
        : {}),
    });
  }

  return globalThis[poolKey];
}
