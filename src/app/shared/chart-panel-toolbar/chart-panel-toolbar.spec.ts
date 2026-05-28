import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChartPanelToolbar } from './chart-panel-toolbar';

describe('ChartPanelToolbar', () => {
  let component: ChartPanelToolbar;
  let fixture: ComponentFixture<ChartPanelToolbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChartPanelToolbar],
    }).compileComponents();

    fixture = TestBed.createComponent(ChartPanelToolbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
