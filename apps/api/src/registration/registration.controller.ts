import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ClientIp, Public } from '../auth/decorators';
import { RegistrationService } from './registration.service';
import { RegisterDto, ScanDto } from './registration.dto';

@ApiTags('registration')
@Controller('register')
export class RegistrationController {
  constructor(private readonly reg: RegistrationService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('scan')
  @HttpCode(200)
  scan(@Body() dto: ScanDto) {
    return this.reg.scan(dto.documentType);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  register(@Body() dto: RegisterDto, @ClientIp() ip?: string) {
    return this.reg.register(dto, ip);
  }
}
