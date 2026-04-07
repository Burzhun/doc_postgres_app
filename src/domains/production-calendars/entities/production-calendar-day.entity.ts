import { BaseDbEntity } from 'src/shared/db/base.entity';
import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

export enum DayType {
  WORKING_DAY = 'WORKING_DAY',
  DAY_OFF = 'DAY_OFF',
  NATIONAL_HOLIDAY = 'NATIONAL_HOLIDAY',
  REGIONAL_HOLIDAY = 'REGIONAL_HOLIDAY',
  SHORT_WORKING_DAY = 'SHORT_WORKING_DAY',
  MOVED_WORKING_DAY = 'MOVED_WORKING_DAY',
}

@Entity({ name: 'production_calendar_day' })
@Unique('calendar_day', ['date', 'country', 'regionId'])
export class ProductionCalendarDayEntity extends BaseDbEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'date', nullable: false })
  date: string;

  @Column({ type: 'varchar', length: 2, nullable: false })
  country: string;

  @Column({ type: 'int', nullable: true })
  regionId: number;

  @Column({ type: 'int', name: 'working_hours', nullable: false })
  workingHours: number;

  @Column({ type: 'varchar', name: 'week_day', length: 2, nullable: false })
  weekDay: string;

  @Column({ name: 'day_type', type: 'enum', enum: DayType, nullable: false })
  dayType: DayType;
}
