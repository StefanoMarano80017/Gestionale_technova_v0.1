import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SchedulerResource } from './scheduler-resource';

describe('SchedulerResource', () => {
  let component: SchedulerResource;
  let fixture: ComponentFixture<SchedulerResource>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchedulerResource],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulerResource);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
