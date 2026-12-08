const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const init = async () => {
  // 1. Connect to default 'postgres' database to create 'carpool_db'
  const adminClient = new Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    database: 'postgres'
  });

  try {
    await adminClient.connect();
    console.log("Connected to PostgreSQL...");

    const dbName = process.env.DB_DATABASE;
    const checkDb = await adminClient.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);

    if (checkDb.rows.length === 0) {
      console.log(`Creating database ${dbName}...`);
      await adminClient.query(`CREATE DATABASE ${dbName}`);
    } else {
      console.log(`Database ${dbName} already exists.`);
    }
  } catch (err) {
    console.error("Error creating database:", err);
  } finally {
    await adminClient.end();
  }

  // 2. Connect to 'carpool_db' to create tables
  const client = new Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    database: process.env.DB_DATABASE
  });

  try {
    await client.connect();
    console.log(`Connected to ${process.env.DB_DATABASE}...`);

    const schemaPath = path.join(__dirname, '..', 'postgresql_schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    console.log("Running schema script...");
    await client.query(schemaSql);
    console.log("Tables created successfully!");

  } catch (err) {
    console.error("Error creating tables:", err);
  } finally {
    await client.end();
  }
};

init();
