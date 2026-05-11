import { Client } from 'pg';

export type PostgresConnectionConfig = {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
};

export function getPostgresConnectionConfig(): PostgresConnectionConfig {
  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number.parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'pickleball',
  };
}

function quoteIdentifier(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export async function ensurePostgresDatabaseExists(
  config: PostgresConnectionConfig,
): Promise<void> {
  const bootstrapDatabase = process.env.DB_BOOTSTRAP_DB || 'postgres';

  if (config.database === bootstrapDatabase) {
    return;
  }

  const client = new Client({
    host: config.host,
    port: config.port,
    user: config.username,
    password: config.password,
    database: bootstrapDatabase,
  });

  await client.connect();

  try {
    const result = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [config.database],
    );

    if (result.rowCount === 0) {
      await client.query(`CREATE DATABASE ${quoteIdentifier(config.database)}`);
    }
  } catch (error: unknown) {
    if (
      !(error instanceof Error) ||
      !('code' in error) ||
      error.code !== '42P04'
    ) {
      throw error;
    }
  } finally {
    await client.end();
  }
}
