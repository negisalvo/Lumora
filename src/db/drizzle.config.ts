import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
const sqlHost = process.env.SQL_HOST;
const sqlDbName = process.env.SQL_DB_NAME;
const user = process.env.SQL_ADMIN_USER || process.env.SQL_USER;
const password = process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD;

if (!databaseUrl && !sqlHost) {
  throw new Error('Either DATABASE_URL or SQL_HOST must be set in environment variables.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: sqlHost ? {
    host: sqlHost,
    user: user!,
    password: password!,
    database: sqlDbName!,
    ssl: false,
  } : {
    url: databaseUrl!,
    ssl: databaseUrl!.includes('localhost') || databaseUrl!.includes('127.0.0.1') ? false : { rejectUnauthorized: false }
  },
  verbose: true,
});
