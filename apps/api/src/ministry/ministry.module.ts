import { Module } from '@nestjs/common';
import { MinistryController } from './ministry.controller';
import { MinistryService } from './ministry.service';
import { VitalsModule } from '../vitals/vitals.controller';

@Module({ imports: [VitalsModule], controllers: [MinistryController], providers: [MinistryService] })
export class MinistryModule {}
