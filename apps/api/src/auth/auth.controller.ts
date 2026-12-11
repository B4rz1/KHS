import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { ClinicianLoginDto, RefreshDto, RequestOtpDto, VerifyOtpDto } from './dto';
import { ClientIp, Public } from './decorators';

/** Two separate sign-in routes: one for patients, one for clinicians. */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('patient/otp')
  @HttpCode(200)
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.auth.requestPatientOtp(dto.identifier);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('patient/verify')
  @HttpCode(200)
  verifyOtp(@Body() dto: VerifyOtpDto, @ClientIp() ip?: string) {
    return this.auth.verifyPatientOtp(dto.identifier, dto.code, ip);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('clinician/login')
  @HttpCode(200)
  clinicianLogin(@Body() dto: ClinicianLoginDto, @ClientIp() ip?: string) {
    return this.auth.clinicianLogin(dto.licenceNumber, dto.password, dto.code, ip);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Body() dto: RefreshDto) {
    await this.auth.logout(dto.refreshToken);
  }
}
