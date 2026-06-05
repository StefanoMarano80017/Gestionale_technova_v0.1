import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SchedulerContainer } from './scheduler-container';

describe('SchedulerContainer', () => {
  let component: SchedulerContainer;
  let fixture: ComponentFixture<SchedulerContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchedulerContainer],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulerContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
