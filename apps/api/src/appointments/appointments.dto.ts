import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class BookAppointmentDto {
  @ApiProperty() @IsUUID() slotId: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) reason?: string;
  @ApiProperty() @IsBoolean() shareRecord: boolean;
  @ApiProperty({ enum: ['CARD', 'AT_RECEPTION'] }) @IsIn(['CARD', 'AT_RECEPTION']) paymentMethod: 'CARD' | 'AT_RECEPTION';
  @ApiPropertyOptional({ description: 'Saved card id when paying by card' }) @IsOptional() @IsUUID() cardId?: string;
}
