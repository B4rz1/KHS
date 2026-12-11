import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ScheduleDto {
  @ApiProperty({ example: '2026-12-14T09:30:00.000Z' }) @IsDateString() at: string;
}

export class PerformDto {
  @ApiPropertyOptional({ example: 'DLP 320 mGy·cm' }) @IsOptional() @IsString() @MaxLength(80) radiationDose?: string;
}

export class ReportDto {
  @ApiProperty() @IsString() @MinLength(10) @MaxLength(6000) findings: string;
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(2000) impression: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() critical?: boolean;
}
