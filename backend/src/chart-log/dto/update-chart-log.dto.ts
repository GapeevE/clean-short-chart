import { PartialType } from '@nestjs/swagger';
import { CreateChartLogDto } from './create-chart-log.dto';

export class UpdateChartLogDto extends PartialType(CreateChartLogDto) {}
