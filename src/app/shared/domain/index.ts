/**
 * Dominio condiviso: modelli + mock usati da più feature (Scheduler e
 * Riconciliazione). Spostati qui da `features/scheduler/models` per essere
 * la sorgente dati unica. Lo Scheduler li ri-esporta dal suo barrel per
 * retro-compatibilità (nessun import di feature modificato).
 */
export * from './employee.domain';
export * from './project.domain';
export * from './task.domain';
export * from './scheduler.mock';
