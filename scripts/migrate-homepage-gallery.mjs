import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import mysql from "mysql2/promise";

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
      new URL("../database/migrate-homepage-gallery.sql", import.meta.url),
      "utf8",
    );
    for (const statement of migration.split(";").map((part) => part.trim()).filter(Boolean)) {
      await connection.query(statement);
    }

    const [tables] = await connection.query(
      `SELECT TABLE_NAME AS tableName
       FROM information_schema.tables
       WHERE table_schema = DATABASE()
         AND table_name = 'homepage_gallery_images'`,
    );
    if (!tables.length) {
      throw new Error("Migration verification failed; homepage_gallery_images was not created.");
    }

    console.log("Homepage gallery migration verified.");
  } finally {
    if (connection) await connection.end();
  }
}

migrate().catch((error) => {
  console.error("Homepage gallery migration failed:", error.message);
  process.exitCode = 1;
});
