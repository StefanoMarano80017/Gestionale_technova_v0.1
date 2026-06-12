import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResourceStatsBar } from './resource-stats-bar';

describe('ResourceStatsBar', () => {
  let component: ResourceStatsBar;
  let fixture: ComponentFixture<ResourceStatsBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResourceStatsBar],
    }).compileComponents();

    fixture = TestBed.createComponent(ResourceStatsBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
