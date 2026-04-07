import { Controller, Post } from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';

import { Public } from '../../shared/decorators/public.decorator';

import { ProductionCalendarService } from './production-calendars.service';

@Controller({ path: 'production-calendar' })
export class ProductionCalendarsController {
  constructor(private readonly service: ProductionCalendarService) {}

  @Public()
  @ApiExcludeEndpoint()
  @Post('force-load')
  async forceLoad() {
    await this.service.loadCountryData();
    await this.service.loadCountryDataNextYear();
  }
}
