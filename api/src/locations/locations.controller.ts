import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locations: LocationsService) {}
  @Get('search')
  search(@Query('q') q: string) {
    if (!q || q.trim().length < 2) throw new BadRequestException('Enter at least two characters to search.');
    return this.locations.search(q.trim());
  }
}
