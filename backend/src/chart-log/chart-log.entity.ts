import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * `pg` returns `numeric` columns as strings to avoid float precision loss.
 * This transformer surfaces them as JS numbers in API responses while
 * persisting whatever value TypeORM hands the driver.
 */
const numericTransformer = {
  to: (value: number) => value,
  from: (value: string | null) => (value === null ? null : parseFloat(value)),
};

@Entity('chart_log')
export class ChartLog {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  /**
   * Stored as a SQL `date` (no time component), which guarantees that each
   * calendar day maps to at most one row — the uniqueness constraint the
   * business rule requires.
   */
  @ApiProperty({ example: '2026-06-14', description: 'Calendar day (unique, no time)' })
  @Column({ type: 'date', unique: true })
  date: string;

  @ApiProperty({ example: 63.75 })
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  cost: number;

  @ApiProperty({ example: 0.71 })
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  cpa: number;

  @ApiProperty({ example: 357.25 })
  @Column({ name: 'roi_confirmed', type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  roi_confirmed: number;

  @ApiProperty({ example: 90 })
  @Column({ type: 'integer' })
  conversion: number;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
