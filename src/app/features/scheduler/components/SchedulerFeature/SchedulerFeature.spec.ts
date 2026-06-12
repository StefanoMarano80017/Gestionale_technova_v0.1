import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SchedulerFeature } from './SchedulerFeature';

describe('SchedulerFeature', () => {
  let component: SchedulerFeature;
  let fixture: ComponentFixture<SchedulerFeature>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchedulerFeature],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulerFeature);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
