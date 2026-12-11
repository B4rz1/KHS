import { Module } from '@nestjs/common';
import { MedicinesController, StockController } from './medicines.controller';
import { MedicinesService } from './medicines.service';

@Module({ controllers: [MedicinesController, StockController], providers: [MedicinesService], exports: [MedicinesService] })
export class MedicinesModule {}
