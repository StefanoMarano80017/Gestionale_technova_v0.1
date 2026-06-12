import { SimpleChange } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { SchedulerTimeline } from './scheduler-timeline';

import {
  ResourceStats,
  SchedulerRowViewModel,
  SchedulerTaskViewModel,
  SchedulerViewModel,
} from '../../models/index';

/**
 * Test del componente Timeline. Verifichiamo la LOGICA di presentazione
 * (collapse/expand, righe derivate, eventi) senza renderizzare l'intero
 * template (che richiederebbe scrollRef/ResizeObserver): chiamiamo `ngOnChanges`
 * manualmente — i guard su `scrollRef` rendono la centratura inerte nel test.
 */
describe('SchedulerTimeline', () => {
  const stats = (percentage = 0): ResourceStats => ({
    ricerca: 0,
    ricercaPercent: 0,
    sviluppo: 0,
    sviluppoPercent: 0,
    ferieOre: 0,
    feriePercent: 0,
    totalAllocated: 0,
    capacity: 100,
    percentage,
  });

  const task = (id: number, x: number, width: number): SchedulerTaskViewModel => ({
    id,
    start: '2026-06-01',
    end: '2026-06-01',
    stats: stats(),
    layout: { x, width, color: 'hsl(0,0%,50%)' },
  });

  const fourLaneRow: SchedulerRowViewModel = {
    resource: 'Mario',
    tasks: [],
    lanes: [
      [task(1, 0, 78)],
      [task(2, 0, 78)],
      [task(3, 156, 78)],
      [task(4, 234, 78)],
    ],
    stats: stats(),
    laneHeight: 50,
  };
  fourLaneRow.tasks = fourLaneRow.lanes.flat();

  const mockVm: SchedulerViewModel = {
    days: [
      {
        date: new Date(2026, 5, 1),
        label: 1,
        x: 0,
        unitWidth: 78,
        viewType: 'day',
        type: 'weekday',
        monthStart: true,
        monthLabel: 'giu',
        limit: 'day',
      },
      {
        date: new Date(2026, 5, 2),
        label: 2,
        x: 78,
        unitWidth: 78,
        viewType: 'day',
        type: 'weekday',
        monthStart: false,
        monthLabel: 'giu',
        limit: 'day',
      },
    ],
    rows: [fourLaneRow],
    summary: {
      stats: stats(),
      totalResources: 1,
      totalTasks: 4,
      overloadedResources: 0,
      utilization: 0,
      projects: [],
    },
    timelineWidth: 156,
    hasTasks: true,
    totalResources: 1,
  };

  function makeComponent(): SchedulerTimeline {
    TestBed.configureTestingModule({ imports: [SchedulerTimeline] });
    const fixture = TestBed.createComponent(SchedulerTimeline);
    return fixture.componentInstance;
  }

  function applyVm(component: SchedulerTimeline, vm: SchedulerViewModel | null): void {
    const prev = component.vm;
    component.vm = vm;
    component.ngOnChanges({ vm: new SimpleChange(prev, vm, prev === null) });
  }

  it('should create', () => {
    expect(makeComponent()).toBeTruthy();
  });

  it('senza vm: nessuna riga, nessun overlay', () => {
    const c = makeComponent();
    expect(c.rowsVM()).toEqual([]);
    expect(c.overlayVM()).toBeNull();
  });

  it('riga a 4 corsie: collassata di default mostra +N nascosti', () => {
    const c = makeComponent();
    applyVm(c, mockVm);
    const [r] = c.rowsVM();
    expect(r.visibleLanes).toBe(2);
    expect(r.hiddenTaskCount).toBe(2);
    expect(r.height).toBe(100);
    expect(r.bars.length).toBe(2);
  });

  it('toggleExpand espande/comprime la riga', () => {
    const c = makeComponent();
    applyVm(c, mockVm);

    c.toggleExpand('Mario');
    let [r] = c.rowsVM();
    expect(r.expanded).toBe(true);
    expect(r.visibleLanes).toBe(4);
    expect(r.hiddenTaskCount).toBe(0);
    expect(r.height).toBe(200);

    c.toggleExpand('Mario');
    [r] = c.rowsVM();
    expect(r.expanded).toBe(false);
    expect(r.visibleLanes).toBe(2);
  });

  it('viewMode e timelineW derivano dal vm', () => {
    const c = makeComponent();
    applyVm(c, mockVm);
    expect(c.viewMode()).toBe('day');
    expect(c.timelineW()).toBe(156);
    expect(c.unitWidth()).toBe(78);
  });
});
