import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ChartLog } from '../chart-log/chart-log.entity';

/**
 * Single source of truth for the DB connection, shared by the Nest app
 * (AppModule) and the standalone seed script (database/seed.ts).
 */
export function buildTypeOrmOptions(): TypeOrmModuleOptions {
  return {
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'chartlog',
    entities: [ChartLog],
    // Auto-schema-sync is fine for this demo; use migrations in production.
    synchronize: true,
  };
}
