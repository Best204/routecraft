import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import mysql from "mysql2/promise";
import { seedPlaces } from "../lib/routecraft/places.mjs";

async function migrate() {
  nextEnv.loadEnvConfig(process.cwd());
  const required = ["DB_HOST", "DB_USERNAME", "DB_PASSWORD", "DB_DATABASE"];
  const missing = required.filter(
    (key) => process.env[key] === undefined || (key !== "DB_PASSWORD" && !process.env[key]),
  );
  if (missing.length) {
    throw new Error(`Missing database configuration: ${missing.join(", ")}`);
  }

  const port = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT must be a valid TCP port");
  }

  const sslMode = process.env.DB_SSL?.toLowerCase();
  if (sslMode && !["true", "false"].includes(sslMode)) {
    throw new Error("DB_SSL must be true or false");
  }
  if (process.env.DB_SSL_CA && sslMode !== "true") {
    throw new Error("DB_SSL_CA requires DB_SSL=true");
  }

  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port,
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      charset: "utf8mb4",
      ...(sslMode === "true"
        ? {
            ssl: {
              rejectUnauthorized: true,
              ...(process.env.DB_SSL_CA
                ? { ca: await readFile(process.env.DB_SSL_CA) }
                : {}),
            },
          }
        : {}),
    });

    const migration = await readFile(
      new URL("../database/migrate-routecraft-places.sql", import.meta.url),
      "utf8",
    );
    await connection.query(migration);

    for (const place of seedPlaces) {
      await connection.execute(
        `INSERT IGNORE INTO places
          (id, name, category, place_type, latitude, longitude, description, visit_minutes, address, is_builtin)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          place.id,
          place.name,
          place.category,
          place.type,
          place.lat,
          place.lng,
          place.description,
          place.visitMinutes,
          place.address,
        ],
      );
    }

    const [counts] = await connection.query(
      "SELECT COUNT(*) AS total, SUM(is_builtin = 1) AS builtIn FROM places",
    );
    console.log(
      `RouteCraft places migration complete: ${counts[0].builtIn} built-in places seeded; ${counts[0].total} total places.`,
    );
  } finally {
    if (connection) await connection.end();
  }
}

migrate().catch((error) => {
  console.error("RouteCraft places migration failed:", error.message);
  process.exitCode = 1;
});
