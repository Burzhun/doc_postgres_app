import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { catchError, firstValueFrom } from 'rxjs';
import { regionsCodes } from 'src/shared/lib/calendarRegions';
import { formatCalendarDate } from 'src/shared/lib/dates';
import { Traced } from 'src/telemetry/traced.decorator';
import { In, MoreThanOrEqual, Repository } from 'typeorm';

import { DayType, ProductionCalendarDayEntity } from './entities/production-calendar-day.entity';
import { ProductionCalendarResponse } from './responses/production-calendar.response';

@Injectable()
export class ProductionCalendarService {
  private logger = new Logger(ProductionCalendarService.name);

  constructor(
    @InjectRepository(ProductionCalendarDayEntity)
    private repo: Repository<ProductionCalendarDayEntity>,
    private readonly httpService: HttpService,
  ) {}

  async loadCalendarData(country: string, nextYear: boolean, region?: number) {
    const d = new Date();
    const month = (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1);
    const year = d.getFullYear() + (nextYear ? 1 : 0);
    const dateRange = `01.${month}.${year}-31.12.${year}`;
    const url = `/${country}/${dateRange}/json`;

    const response = await firstValueFrom(
      this.httpService
        .get<ProductionCalendarResponse>(url, {
          data: {
            region,
          },
        })
        .pipe(
          catchError((e) => {
            this.logger.error('Произошла ошибка при загрузке производственных календарей');
            throw new HttpException(e.response.data, e.response.status);
          }),
        ),
    );

    const data = response.data.days.map((day) => {
      return {
        date: formatCalendarDate(day.date),
        country,
        regionId: region || 0,
        workingHours: day.working_hours,
        weekDay: day.week_day,
        dayType: Object.values(DayType)[day.type_id - 1],
      };
    });

    if (response.data.status === 'ok') {
      await this.repo
        .createQueryBuilder()
        .insert()
        .into(ProductionCalendarDayEntity)
        .values(data)
        .orUpdate(['working_hours', 'day_type'], 'calendar_day', {
          skipUpdateIfNoValuesChanged: true,
          upsertType: 'on-conflict-do-update',
        })
        .execute();
    }
    this.logger.log(`Обновлен производственный календарь за период (${dateRange})`);
  }

  @Cron('0 0 2 * * *')
  @Traced()
  async loadCountryData() {
    this.logger.log('Начинается процесс загрузки производственных календарей');
    await this.loadCalendarData('ru', false);
    await this.loadCalendarData('ru', false, regionsCodes['Республика Татарстан']);
    this.logger.log('Процесс загрузки производственных календарей завершен');
  }

  @Cron('0 30 2 * * *')
  @Traced()
  async loadCountryDataNextYear() {
    this.logger.log('Начинается процесс загрузки производственных календарей за следующий год');
    await this.loadCalendarData('ru', true);
    await this.loadCalendarData('ru', true, regionsCodes['Республика Татарстан']);
    this.logger.log('Процесс загрузки производственных календарей за следующий год завершен');
  }

  async getPeriodEnd(startDate: string, n: number, regionId = 0, country = 'ru') {
    const formattedDate = formatCalendarDate(startDate);
    const result = await this.repo.find({
      order: {
        date: 'ASC',
      },
      where: {
        dayType: In([DayType.MOVED_WORKING_DAY, DayType.WORKING_DAY, DayType.SHORT_WORKING_DAY]),
        date: MoreThanOrEqual(formattedDate),
        regionId,
        country,
      },
      skip: n,
      take: 1,
    });
    return result;
  }
}
