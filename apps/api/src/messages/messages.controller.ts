import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ActingFor, PatientContext } from '../common/acting-for';
import { MessagesService } from './messages.service';

export class SendMessageDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(4000) body: string;
}

/** Patients message a hospital, clinic or pharmacy, not an individual doctor. */
@ApiTags('messages')
@ApiBearerAuth()
@PatientOnly()
@Controller('conversations')
export class MessagesController {
  constructor(
    private readonly messages: MessagesService,
    private readonly ctx: PatientContext,
  ) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @ActingFor() actingFor?: string) {
    return this.messages.listForPatient(await this.ctx.resolve(user, actingFor));
  }

  @Get(':id')
  async thread(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ActingFor() actingFor?: string) {
    return this.messages.threadForPatient(await this.ctx.resolve(user, actingFor), id);
  }

  @Post(':id/messages')
  async send(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SendMessageDto, @ActingFor() actingFor?: string) {
    return this.messages.sendFromPatient(await this.ctx.resolve(user, actingFor), id, dto.body.trim());
  }
}
