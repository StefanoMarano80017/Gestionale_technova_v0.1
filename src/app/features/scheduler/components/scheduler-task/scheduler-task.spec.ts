import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SchedulerTask } from './scheduler-task';

describe('SchedulerTask', () => {
  let component: SchedulerTask;
  let fixture: ComponentFixture<SchedulerTask>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchedulerTask],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulerTask);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
