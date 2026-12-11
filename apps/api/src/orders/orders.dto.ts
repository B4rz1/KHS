import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength, ValidateNested } from 'class-validator';

export class MedicineDto {
  @ApiProperty({ example: 'Amlodipine 5mg tablets' }) @IsString() @MinLength(2) @MaxLength(160) name: string;
  @ApiProperty({ example: 'One daily' }) @IsString() @MinLength(1) @MaxLength(120) dose: string;
  @ApiProperty({ example: '28 tablets' }) @IsString() @MinLength(1) @MaxLength(60) quantity: string;
  @ApiPropertyOptional({ example: 'Take in the morning' }) @IsOptional() @IsString() @MaxLength(300) instructions?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() repeat?: boolean;
}

export class PrescribeDto {
  @ApiProperty({ type: [MedicineDto] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => MedicineDto) medicines: MedicineDto[];
  @ApiPropertyOptional({ description: "Pharmacy. Defaults to the patient's nominated pharmacy." }) @IsOptional() @IsUUID() pharmacyId?: string;
}

export class LabOrderDto {
  @ApiProperty() @IsUUID() labId: string;
  @ApiProperty({ example: ['HbA1c', 'Cholesterol (total)'] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(120, { each: true }) tests: string[];
  @ApiProperty({ enum: ['ROUTINE', 'URGENT'] }) @IsIn(['ROUTINE', 'URGENT']) priority: 'ROUTINE' | 'URGENT';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) clinicalNotes?: string;
}

export class ReferralDto {
  @ApiProperty() @IsUUID() toFacilityId: string;
  @ApiProperty({ example: 'Cardiology' }) @IsString() @MinLength(2) @MaxLength(80) specialty: string;
  @ApiProperty() @IsString() @MinLength(10) @MaxLength(2000) reason: string;
  @ApiProperty({ enum: ['ROUTINE', 'URGENT'] }) @IsIn(['ROUTINE', 'URGENT']) urgency: 'ROUTINE' | 'URGENT';
}

export class ReferralDecisionDto {
  @ApiProperty({ enum: ['ACCEPT', 'DECLINE'] }) @IsIn(['ACCEPT', 'DECLINE']) decision: 'ACCEPT' | 'DECLINE';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) response?: string;
}
