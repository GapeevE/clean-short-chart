import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';
import { buildTypeOrmOptions } from './database/typeorm.config';
import { ChartLogModule } from './chart-log/chart-log.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(buildTypeOrmOptions() as DataSourceOptions),
    ChartLogModule,
  ],
})
export class AppModule {}
