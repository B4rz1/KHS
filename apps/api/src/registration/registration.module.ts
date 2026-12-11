import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { RegistrationController } from './registration.controller';
import { RegistrationService } from './registration.service';

@Module({ imports: [JwtModule.register({})], controllers: [RegistrationController], providers: [RegistrationService] })
export class RegistrationModule {}
