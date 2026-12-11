import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { BLOOD_GROUPS, OCCUPATIONS } from '@khs/shared';

/** Only these fields can be edited. Name, date of birth, sex and ID come from the scanned document. */
export class UpdateProfileDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @ApiPropertyOptional({ enum: BLOOD_GROUPS }) @IsOptional() @IsIn([...BLOOD_GROUPS]) bloodType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) emergencyContact?: string;
  @ApiPropertyOptional({ enum: OCCUPATIONS }) @IsOptional() @IsIn([...OCCUPATIONS]) occupation?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['en', 'ckb', 'kmr', 'ar']) preferredLanguage?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() peshmergaGreetingOn?: boolean;
}

export class CookieChoicesDto {
  @ApiPropertyOptional() @IsBoolean() preferences: boolean;
  @ApiPropertyOptional() @IsBoolean() statistics: boolean;
}
