// =====================================================================
// SHARED LAYOUTS — primitive di layout business-independent.
//
// Catturano lo SCHELETRO visivo/strutturale condiviso dalle feature
// (reconciliation, scheduler) senza logica di dominio. Composizione via
// content-projection, configurazione minima (un solo input: ContentStage.topBorder).
// Vedi README.md per linee guida e composizione tipica.
// =====================================================================
export { FeatureShell } from './feature-shell/feature-shell';
export { ContentStage } from './content-stage/content-stage';
export { ToolbarContainer } from './toolbar-container/toolbar-container';
export { FooterBar } from './footer-bar/footer-bar';
export { MasterDetailWorkspace } from './master-detail-workspace/master-detail-workspace';
