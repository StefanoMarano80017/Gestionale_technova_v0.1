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

  static readonly monthLong: string[] = [
    'Gennaio',
    'Febbraio',
    'Marzo',
    'Aprile',
    'Maggio',
    'Giugno',
    'Luglio',
    'Agosto',
    'Settembre',
    'Ottobre',
    'Novembre',
    'Dicembre',
  ];

  /** Intestazioni colonne della griglia calendario, lunedì-first. */
  static readonly weekdayShort: string[] = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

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

  /**
   * Formatta una data come ISO locale `YYYY-MM-DD` SENZA conversione UTC,
   * così da combaciare con i campi `start`/`end`/`dailyLogs.date` del dominio
   * (che sono già stringhe locali). `toISOString()` non è sicuro: sposterebbe
   * il giorno per i fusi a ovest di Greenwich.
   */
  static toIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const d = date.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Costruisce la matrice della vista mensile (settimane × 7 giorni),
   * lunedì-first. Include i giorni "spillover" dei mesi adiacenti necessari
   * a riempire la prima e l'ultima settimana, così la griglia è sempre
   * rettangolare (tipicamente 5 o 6 righe).
   */
  static getMonthMatrix(monthDate: Date): Date[][] {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const firstOfMonth = new Date(year, month, 1);
    const lastOfMonth = new Date(year, month + 1, 0);

    // Giorni da arretrare per raggiungere il lunedì (getDay: 0=dom … 6=sab).
    const leading = (firstOfMonth.getDay() + 6) % 7;
    // Giorni da avanzare per chiudere sulla domenica.
    const trailing = (7 - lastOfMonth.getDay()) % 7;

    const totalDays = leading + lastOfMonth.getDate() + trailing;

    const weeks: Date[][] = [];
    for (let i = 0; i < totalDays; i++) {
      if (i % 7 === 0) weeks.push([]);
      // `new Date(year, month, dayOffset)` normalizza correttamente i giorni
      // <1 (mese precedente) e >ultimo (mese successivo).
      weeks[weeks.length - 1].push(new Date(year, month, 1 - leading + i));
    }

    return weeks;
  }
}
