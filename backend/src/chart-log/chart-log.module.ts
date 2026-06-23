import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChartLog } from './chart-log.entity';
import { ChartLogController } from './chart-log.controller';
import { ChartLogService } from './chart-log.service';

@Module({
  imports: [TypeOrmModule.forFeature([ChartLog])],
  controllers: [ChartLogController],
  providers: [ChartLogService],
})
export class ChartLogModule {}
