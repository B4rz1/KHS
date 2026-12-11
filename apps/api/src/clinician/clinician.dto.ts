import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class BreakGlassDto {
  @ApiProperty({ example: 'Unconscious patient in the emergency department' })
  @IsString() @MinLength(10) @MaxLength(500) reason: string;
}

export const ENTRY_SECTIONS = [
  'VISITS', 'PAST_MEDICAL', 'PAST_SURGICAL', 'DRUG_HISTORY', 'ALLERGIES', 'SOCIAL', 'FAMILY',
  'LAB_RESULTS', 'INVESTIGATIONS', 'IMAGING', 'VACCINATIONS', 'DOCUMENTS', 'CONSULTATION_NOTE',
] as const;

export class AddEntryDto {
  @ApiProperty({ enum: ENTRY_SECTIONS }) @IsIn([...ENTRY_SECTIONS]) section: (typeof ENTRY_SECTIONS)[number];
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(200) title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(4000) body?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) chip?: string;
  @ApiPropertyOptional({ enum: ['OK', 'WARN', 'BAD', 'NEUTRAL'] }) @IsOptional() @IsIn(['OK', 'WARN', 'BAD', 'NEUTRAL']) tone?: 'OK' | 'WARN' | 'BAD' | 'NEUTRAL';
}

export class DecideDto {
  @ApiProperty({ enum: ['APPROVE', 'DECLINE', 'UNDO'] }) @IsIn(['APPROVE', 'DECLINE', 'UNDO']) decision: 'APPROVE' | 'DECLINE' | 'UNDO';
}

export class SessionDto {
  @ApiProperty({ example: '2026-12-14' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
  @ApiProperty({ example: '13:00' }) @Matches(/^\d{2}:\d{2}$/) from: string;
  @ApiProperty({ example: '15:00' }) @Matches(/^\d{2}:\d{2}$/) to: string;
}

export class ContactDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(4000) body: string;
  @ApiPropertyOptional({ description: 'Also send an SMS saying there is a new message (never the content)' })
  @IsOptional() @IsBoolean() sms?: boolean;
}
