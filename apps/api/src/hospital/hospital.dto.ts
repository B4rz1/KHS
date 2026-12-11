import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class ArrivalDto {
  @ApiProperty({ description: 'KHS number, national ID or phone', example: 'KH-100502' }) @IsString() @MinLength(4) @MaxLength(40) identifier: string;
  @ApiProperty({ enum: ['AMBULANCE', 'WALK_IN'] }) @IsIn(['AMBULANCE', 'WALK_IN']) arrivalMode: 'AMBULANCE' | 'WALK_IN';
  @ApiProperty({ example: 'Chest pain for 1 hour' }) @IsString() @MinLength(3) @MaxLength(300) complaint: string;
}

export class ObservationsDto {
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(20) @Max(250) pulse?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(40) @Max(300) systolic?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(20) @Max(200) diastolic?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(30) @Max(45) temperature?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(50) @Max(100) spo2?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(4) @Max(70) respRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10) pain?: number;
}

export class TriageDto {
  @ApiProperty({ minimum: 1, maximum: 5, description: '1 immediate, 2 very urgent, 3 urgent, 4 standard, 5 non-urgent' }) @IsInt() @Min(1) @Max(5) triage: number;
  @ApiPropertyOptional({ type: ObservationsDto }) @IsOptional() @ValidateNested() @Type(() => ObservationsDto) observations?: ObservationsDto;
}

export class EdDischargeDto {
  @ApiProperty() @IsString() @MinLength(5) @MaxLength(3000) note: string;
}

export class AdmitDto {
  @ApiProperty() @IsUUID() wardId: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() bedId?: string;
  @ApiProperty() @IsString() @MinLength(5) @MaxLength(1000) reason: string;
}

export class ElectiveAdmitDto extends AdmitDto {
  @ApiProperty() @IsUUID() patientId: string;
  @ApiProperty({ enum: ['ELECTIVE', 'REFERRAL', 'TRANSFER'] }) @IsIn(['ELECTIVE', 'REFERRAL', 'TRANSFER']) source: string;
}

export class DischargeDto {
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(6000) summary: string;
}

export class MoveDto {
  @ApiProperty() @IsUUID() bedId: string;
}
