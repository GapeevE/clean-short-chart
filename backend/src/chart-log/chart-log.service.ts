import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChartLog } from './chart-log.entity';
import { CreateChartLogDto } from './dto/create-chart-log.dto';
import { UpdateChartLogDto } from './dto/update-chart-log.dto';

@Injectable()
export class ChartLogService {
  constructor(
    @InjectRepository(ChartLog)
    private readonly repo: Repository<ChartLog>,
  ) {}

  /** Normalize any date/datetime input to a `YYYY-MM-DD` calendar day. */
  private toDay(date: string): string {
    return new Date(date).toISOString().slice(0, 10);
  }

  /**
   * Create-or-update by day. The `date` column is unique per calendar day,
   * so if a row already exists for that day we update it instead of inserting
   * a duplicate. This makes the endpoint idempotent per day (an upsert).
   */
  async create(dto: CreateChartLogDto): Promise<ChartLog> {
    const day = this.toDay(dto.date);
    const existing = await this.repo.findOne({ where: { date: day } });

    if (existing) {
      this.repo.merge(existing, { ...dto, date: day });
      return this.repo.save(existing);
    }

    const created = this.repo.create({ ...dto, date: day });
    return this.repo.save(created);
  }

  findAll(): Promise<ChartLog[]> {
    return this.repo.find({ order: { date: 'ASC' } });
  }

  async findOne(id: number): Promise<ChartLog> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`ChartLog #${id} not found`);
    }
    return entity;
  }

  /**
   * Update by id. If the payload moves the row onto a day already owned by
   * another row, we fold the changes into that day's row (and remove the
   * source row) so the per-day uniqueness invariant is never violated.
   */
  async update(id: number, dto: UpdateChartLogDto): Promise<ChartLog> {
    const entity = await this.findOne(id);

    if (dto.date) {
      const day = this.toDay(dto.date);
      const owner = await this.repo.findOne({ where: { date: day } });

      if (owner && owner.id !== entity.id) {
        this.repo.merge(owner, { ...dto, date: day });
        await this.repo.remove(entity);
        return this.repo.save(owner);
      }

      this.repo.merge(entity, { ...dto, date: day });
      return this.repo.save(entity);
    }

    this.repo.merge(entity, dto);
    return this.repo.save(entity);
  }

  async remove(id: number): Promise<void> {
    const entity = await this.findOne(id);
    await this.repo.remove(entity);
  }
}
