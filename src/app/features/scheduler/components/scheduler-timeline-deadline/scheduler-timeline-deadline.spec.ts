import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SchedulerTimelineDeadline } from './scheduler-timeline-deadline';

describe('SchedulerTimelineDeadline', () => {
  let component: SchedulerTimelineDeadline;
  let fixture: ComponentFixture<SchedulerTimelineDeadline>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchedulerTimelineDeadline],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulerTimelineDeadline);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
