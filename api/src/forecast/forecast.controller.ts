import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ForecastService } from './forecast.service';

@Controller('forecast')
export class ForecastController {
  constructor(private readonly forecast: ForecastService) {}

  @Get()
  getForecast(@Query('latitude') latitude: string, @Query('longitude') longitude: string, @Query('name') name?: string) {
    const lat = Number(latitude), lon = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      throw new BadRequestException('Provide valid latitude and longitude coordinates.');
    }
    return this.forecast.getForecast(lat, lon, name || 'Selected coast');
  }
}
