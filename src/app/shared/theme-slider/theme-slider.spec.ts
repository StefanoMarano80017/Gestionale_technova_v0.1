import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ThemeSlider } from './theme-slider';

describe('ThemeSlider', () => {
  let component: ThemeSlider;
  let fixture: ComponentFixture<ThemeSlider>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ThemeSlider],
    }).compileComponents();

    fixture = TestBed.createComponent(ThemeSlider);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
