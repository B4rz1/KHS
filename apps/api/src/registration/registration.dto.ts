import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Equals, IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { BLOOD_GROUPS, OCCUPATIONS } from '@khs/shared';

export class ScanDto {
  @ApiProperty({ enum: ['NATIONAL_ID', 'PASSPORT'] }) @IsIn(['NATIONAL_ID', 'PASSPORT']) documentType: 'NATIONAL_ID' | 'PASSPORT';
}

export class RegisterDto {
  @ApiProperty({ description: 'Token returned by /register/scan. Holds the locked document details.' }) @IsString() scanToken: string;
  @ApiProperty({ example: '+964 750 123 4567' }) @Matches(/^\+?964\s?7\d{2}\s?\d{3}\s?\d{4}$|^07\d{9}$/) phone: string;
  @ApiPropertyOptional({ enum: BLOOD_GROUPS }) @IsOptional() @IsIn([...BLOOD_GROUPS]) bloodType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) allergies?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) chronicConditions?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) emergencyContact?: string;
  @ApiPropertyOptional({ enum: OCCUPATIONS }) @IsOptional() @IsIn([...OCCUPATIONS]) occupation?: string;
  @ApiProperty({ enum: ['en', 'ckb', 'kmr', 'ar'] }) @IsIn(['en', 'ckb', 'kmr', 'ar']) preferredLanguage: string;
  @ApiProperty() @Equals(true, { message: 'You must accept the terms and privacy policy' }) consentTerms: boolean;
  @ApiProperty() @Equals(true, { message: 'Clinicians treating you must be able to see your record' }) consentShare: boolean;
  @ApiProperty() @Equals(true, { message: 'Confirm the document details are yours' }) consentDocument: boolean;
  @ApiProperty() @IsBoolean() consentAnalytics: boolean;
  @ApiProperty({ enum: ['MONTHLY', 'YEARLY'] }) @IsIn(['MONTHLY', 'YEARLY']) plan: 'MONTHLY' | 'YEARLY';
}
