import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapInput } from './map-input';

describe('MapInput', () => {
  let component: MapInput;
  let fixture: ComponentFixture<MapInput>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MapInput],
    }).compileComponents();

    fixture = TestBed.createComponent(MapInput);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
