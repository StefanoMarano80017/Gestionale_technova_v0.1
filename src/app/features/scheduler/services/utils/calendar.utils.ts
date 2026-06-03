import { DayType } from '../../models/index';

export class CalendarUtils {
  static readonly italianHolidays: string[] = [
    '01-01',
    '01-06',
    '04-25',
    '05-01',
    '06-02',
    '08-15',
    '11-01',
    '12-08',
    '12-25',
    '12-26',
  ];

  static readonly monthShort: string[] = [
    'gen',
    'feb',
    'mar',
    'apr',
    'mag',
    'giu',
    'lug',
    'ago',
    'set',
    'ott',
    'nov',
    'dic',
  ];

  static getDayType(date: Date): DayType {
    const day = date.getDay();

    const mmdd =
      `${(date.getMonth() + 1).toString().padStart(2, '0')}` +
      '-' +
      `${date.getDate().toString().padStart(2, '0')}`;

    if (this.italianHolidays.includes(mmdd)) {
      return 'holiday';
    }

    if (day === 0) return 'sunday';
    if (day === 6) return 'saturday';

    return 'weekday';
  }

  static isWorkingDay(date: Date): boolean {
    const type = this.getDayType(date);
    return type === 'weekday';
  }

  // -----------------------------------------------------------------
  // METODO CORRETTO: Normalizza le ore a 00:00:00 per includere gli estremi
  // -----------------------------------------------------------------
  static countWorkingDays(start: Date, end: Date): number {
    let count = 0;

    // Creiamo copie pulite impostando l'orario a mezzanotte spaccata
    const current = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const stopDate = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    while (current <= stopDate) {
      if (this.isWorkingDay(current)) {
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return count;
  }

  static isLastDayOfMonth(date: Date): boolean {
    return date.getDate() === new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }
}
