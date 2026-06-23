import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsNumber,
  Min,
} from 'class-validator';

export class CreateChartLogDto {
  @ApiProperty({
    example: '2026-06-14',
    description: 'Calendar day. Time component, if any, is ignored — uniqueness is per day.',
  })
  @IsDateString()
  date: string;

  @ApiProperty({ example: 63.75 })
  @IsNumber({ maxDecimalPlaces: 2 })
  cost: number;

  @ApiProperty({ example: 0.71 })
  @IsNumber({ maxDecimalPlaces: 2 })
  cpa: number;

  @ApiProperty({ example: 357.25 })
  @IsNumber({ maxDecimalPlaces: 2 })
  roi_confirmed: number;

  @ApiProperty({ example: 90 })
  @IsInt()
  @Min(0)
  conversion: number;
}
