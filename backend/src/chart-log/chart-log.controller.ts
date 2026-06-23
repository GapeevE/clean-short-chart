import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ChartLogService } from './chart-log.service';
import { ChartLog } from './chart-log.entity';
import { CreateChartLogDto } from './dto/create-chart-log.dto';
import { UpdateChartLogDto } from './dto/update-chart-log.dto';

@ApiTags('chart-log')
@Controller('chart-log')
export class ChartLogController {
  constructor(private readonly service: ChartLogService) {}

  @Post()
  @ApiOperation({
    summary: 'Create or update a chart log entry (upsert by calendar day)',
  })
  @ApiResponse({ status: 201, type: ChartLog })
  create(@Body() dto: CreateChartLogDto): Promise<ChartLog> {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all chart log entries (ascending by date)' })
  @ApiResponse({ status: 200, type: [ChartLog] })
  findAll(): Promise<ChartLog[]> {
    return this.service.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single chart log entry by id' })
  @ApiResponse({ status: 200, type: ChartLog })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ChartLog> {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a chart log entry by id' })
  @ApiResponse({ status: 200, type: ChartLog })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateChartLogDto,
  ): Promise<ChartLog> {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a chart log entry by id' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.service.remove(id);
  }
}
