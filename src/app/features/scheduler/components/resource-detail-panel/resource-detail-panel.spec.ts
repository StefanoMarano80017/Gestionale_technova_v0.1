import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResourceDetailPanel } from './resource-detail-panel';

describe('ResourceDetailPanel', () => {
  let component: ResourceDetailPanel;
  let fixture: ComponentFixture<ResourceDetailPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResourceDetailPanel],
    }).compileComponents();

    fixture = TestBed.createComponent(ResourceDetailPanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
