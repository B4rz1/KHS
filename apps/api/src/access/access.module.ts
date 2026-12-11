import { Global, Module } from '@nestjs/common';
import { AccessService } from './access.service';

/** The access policy and care-relationship checks, shared by every module that touches a record. */
@Global()
@Module({ providers: [AccessService], exports: [AccessService] })
export class AccessModule {}
