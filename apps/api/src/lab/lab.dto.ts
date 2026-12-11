import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

export class ResultLineDto {
  @ApiProperty({ example: 'HbA1c' }) @IsString() @MinLength(1) @MaxLength(120) test: string;
  @ApiProperty({ example: '52' }) @IsString() @MinLength(1) @MaxLength(60) value: string;
  @ApiPropertyOptional({ example: 'mmol/mol' }) @IsOptional() @IsString() @MaxLength(30) unit?: string;
  @ApiPropertyOptional({ example: 'below 42' }) @IsOptional() @IsString() @MaxLength(60) range?: string;
  @ApiProperty({ enum: ['NORMAL', 'LOW', 'HIGH', 'ABNORMAL'] }) @IsIn(['NORMAL', 'LOW', 'HIGH', 'ABNORMAL']) flag: 'NORMAL' | 'LOW' | 'HIGH' | 'ABNORMAL';
}

export class EnterResultsDto {
  @ApiProperty({ type: [ResultLineDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ResultLineDto) results: ResultLineDto[];
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) comment?: string;
}
