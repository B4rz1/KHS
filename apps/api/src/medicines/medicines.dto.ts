import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

export class ReceiveStockDto {
  @ApiProperty() @IsUUID() medicineId: string;
  @ApiProperty({ example: 'B24117' }) @IsString() @MinLength(2) @MaxLength(40) batchNo: string;
  @ApiProperty({ example: 50 }) @IsInt() @Min(1) @Max(100000) quantity: number;
}

export class AdjustStockDto {
  @ApiProperty({ description: 'Change in packs, negative to remove', example: -2 }) @IsInt() @Min(-100000) @Max(100000) change: number;
  @ApiProperty({ enum: ['DISPENSED', 'DAMAGED', 'EXPIRED', 'COUNT_CORRECTION', 'RETURNED'] }) @IsIn(['DISPENSED', 'DAMAGED', 'EXPIRED', 'COUNT_CORRECTION', 'RETURNED']) reason: string;
}

export class MedicineDto {
  @ApiProperty({ example: 'KMCA-2026-0412' }) @IsString() @MinLength(4) @MaxLength(40) registrationNo: string;
  @ApiProperty({ example: 'Amoxicillin' }) @IsString() @MinLength(2) @MaxLength(120) genericName: string;
  @ApiProperty({ example: 'Amoxil' }) @IsString() @MinLength(1) @MaxLength(120) brandName: string;
  @ApiProperty({ example: 'Capsule' }) @IsString() @MinLength(2) @MaxLength(60) form: string;
  @ApiProperty({ example: '500mg' }) @IsString() @MinLength(1) @MaxLength(60) strength: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) manufacturer: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(60) country: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(10) atcCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) officialPriceIQD?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() controlled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() essential?: boolean;
}

export class BatchDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(40) batchNo: string;
  @ApiProperty({ example: '2028-06-30' }) @IsDateString() expiresOn: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() qcPassed?: boolean;
}

export class MedicineStatusDto {
  @ApiProperty({ enum: ['REGISTERED', 'SUSPENDED', 'RECALLED'] }) @IsIn(['REGISTERED', 'SUSPENDED', 'RECALLED']) status: 'REGISTERED' | 'SUSPENDED' | 'RECALLED';
  @ApiPropertyOptional({ description: 'Batch number, to recall one batch only' }) @IsOptional() @IsString() @MaxLength(40) batchNo?: string;
  @ApiProperty() @IsString() @MinLength(5) @MaxLength(1000) note: string;
}
