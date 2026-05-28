import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChartPanelEditor } from './chart-panel-editor';

describe('ChartPanelEditor', () => {
  let component: ChartPanelEditor;
  let fixture: ComponentFixture<ChartPanelEditor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChartPanelEditor],
    }).compileComponents();

    fixture = TestBed.createComponent(ChartPanelEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
