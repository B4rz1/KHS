import { Global, Module } from '@nestjs/common';
import { PatientContext } from './acting-for';

@Global()
@Module({ providers: [PatientContext], exports: [PatientContext] })
export class CommonModule {}
