import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
dayjs.extend(timezone);
const dateFmt = 'DD.MM.YYYY';
const timeFmt = 'HH:mm';
const datetimeFmt = `${dateFmt} ${timeFmt}`;
const mskTimezone = 'Europe/Moscow';

export const formatDate = (date: string | Date, fmt: string = dateFmt) =>
  dayjs(date).locale('ru').format(fmt);
export const formatDatetime = (date: string | Date, fmt: string = datetimeFmt) =>
  dayjs(date).locale('ru').format(fmt);

export const formatDatetimeWithTimezone = (
  date: string | Date,
  timezone: string = mskTimezone,
  fmt: string = datetimeFmt,
) => dayjs(date).tz(timezone).locale('ru').format(fmt);

export const formatCalendarDate = (date: string) => {
  const [day, month, year] = date.split('.');
  return `${year}-${month}-${day}`;
};
