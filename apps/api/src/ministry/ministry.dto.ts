import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export const GOVERNORATES = ['Erbil', 'Sulaymaniyah', 'Duhok', 'Halabja', 'Garmiyan', 'Raparin'] as const;
export const FACILITY_KINDS = ['HOSPITAL', 'CLINIC', 'HEALTH_CENTRE', 'PHARMACY', 'LAB', 'IMAGING'] as const;
export const STAFF_ROLES = ['DOCTOR', 'NURSE', 'PHARMACIST', 'LAB', 'RADIOLOGY', 'RECEPTIONIST', 'FACILITY_ADMIN', 'MINISTRY'] as const;

export class FacilityDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(160) name: string;
  @ApiProperty({ enum: FACILITY_KINDS }) @IsIn(FACILITY_KINDS as unknown as string[]) kind: (typeof FACILITY_KINDS)[number];
  @ApiProperty({ example: 'Teaching hospital' }) @IsString() @MinLength(2) @MaxLength(80) typeLabel: string;
  @ApiProperty({ enum: ['PUBLIC', 'PRIVATE'] }) @IsIn(['PUBLIC', 'PRIVATE']) sector: 'PUBLIC' | 'PRIVATE';
  @ApiProperty({ enum: GOVERNORATES }) @IsIn(GOVERNORATES as unknown as string[]) governorate: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(80) city: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) licenceNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(5000) bedCount?: number;
}

export class ActiveDto {
  @ApiProperty() @IsBoolean() active: boolean;
}

export class StaffDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(120) fullName: string;
  @ApiProperty({ example: 'KRG-MD-10001' }) @IsString() @Matches(/^[A-Z0-9-]{5,30}$/i) licenceNumber: string;
  @ApiProperty({ enum: STAFF_ROLES }) @IsIn(STAFF_ROLES as unknown as string[]) role: (typeof STAFF_ROLES)[number];
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) specialty?: string;
  @ApiProperty() @IsUUID() facilityId: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) phone?: string;
}
