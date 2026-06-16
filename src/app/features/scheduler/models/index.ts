// Dominio + mock ora vivono in shared/domain (sorgente condivisa Scheduler ↔
// Riconciliazione). Ri-esportati qui per retro-compatibilità: nessun import
// interno allo Scheduler cambia.
export * from '../../../shared/domain';

export * from './view/scheduler-view.model';
export * from './view/scheduler-calendar.model';
export * from './ui-state/scheduler-ui-state.model';

export * from './view/scheduler-timeline.model';