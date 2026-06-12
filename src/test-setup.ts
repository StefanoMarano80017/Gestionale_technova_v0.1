// Setup globale per i test unitari (Vitest via @angular/build:unit-test).
// Registra la locale italiana, altrimenti il DatePipe usato dai componenti
// (es. la chip e il calendario, con formati ': it-IT') solleva NG0701 nei test.
// In produzione la registrazione avviene in app.config.ts, non eseguito dai test.
import { registerLocaleData } from '@angular/common';
import localeIt from '@angular/common/locales/it';

registerLocaleData(localeIt);
