import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { ChartLog } from '../chart-log/chart-log.entity';
import { buildTypeOrmOptions } from './typeorm.config';

/**
 * Standalone seed script.
 *
 * Run with:  npm run seed
 *
 * Each row is keyed by calendar day and upserted, so re-running the script
 * never produces duplicates — it just refreshes the values for those days.
 */

type SeedRow = {
  date: string; // YYYY-MM-DD
  cost: number;
  cpa: number;
  roi_confirmed: number;
  conversion: number;
};

const SEED: SeedRow[] = [
  { date: '2026-06-10', cost: 2.04, cpa: 0.68, roi_confirmed: 610.78, conversion: 3 },
  { date: '2026-06-11', cost: 25.85, cpa: 0.86, roi_confirmed: 180.5, conversion: 30 },
  { date: '2026-06-12', cost: 44.36, cpa: 1.23, roi_confirmed: 161.47, conversion: 36 },
  { date: '2026-06-13', cost: 55.65, cpa: 0.79, roi_confirmed: 56.33, conversion: 70 },
  { date: '2026-06-14', cost: 63.75, cpa: 0.71, roi_confirmed: 357.25, conversion: 90 },
];

async function run() {
  const dataSource = new DataSource(
    buildTypeOrmOptions() as DataSourceOptions,
  );
  await dataSource.initialize();
  const repo = dataSource.getRepository(ChartLog);

  for (const row of SEED) {
    const existing = await repo.findOne({ where: { date: row.date } });
    if (existing) {
      repo.merge(existing, row);
      await repo.save(existing);
      // eslint-disable-next-line no-console
      console.log(`updated ${row.date}`);
    } else {
      await repo.save(repo.create(row));
      // eslint-disable-next-line no-console
      console.log(`inserted ${row.date}`);
    }
  }

  await dataSource.destroy();
  // eslint-disable-next-line no-console
  console.log(`Seed complete: ${SEED.length} rows.`);
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err);
  process.exit(1);
});
