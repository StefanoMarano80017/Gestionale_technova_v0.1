import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatsDetailPanel } from './stats-detail-panel';

describe('StatsDetailPanel', () => {
  let component: StatsDetailPanel;
  let fixture: ComponentFixture<StatsDetailPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatsDetailPanel],
    }).compileComponents();

    fixture = TestBed.createComponent(StatsDetailPanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
