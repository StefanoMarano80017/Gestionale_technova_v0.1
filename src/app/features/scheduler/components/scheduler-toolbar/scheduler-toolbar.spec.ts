import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SchedulerToolbar } from './scheduler-toolbar';

describe('SchedulerToolbar', () => {
  let component: SchedulerToolbar;
  let fixture: ComponentFixture<SchedulerToolbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchedulerToolbar],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulerToolbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
