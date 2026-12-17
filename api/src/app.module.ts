import { Module } from '@nestjs/common';
import { ForecastController } from './forecast/forecast.controller';
import { ForecastService } from './forecast/forecast.service';
import { LocationsController } from './locations/locations.controller';
import { LocationsService } from './locations/locations.service';

@Module({ controllers: [ForecastController, LocationsController], providers: [ForecastService, LocationsService] })
export class AppModule {}
