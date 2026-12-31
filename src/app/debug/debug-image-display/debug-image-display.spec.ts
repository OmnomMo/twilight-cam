import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DebugImageDisplay } from './debug-image-display';

describe('DebugImageDisplay', () => {
  let component: DebugImageDisplay;
  let fixture: ComponentFixture<DebugImageDisplay>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DebugImageDisplay],
    }).compileComponents();

    fixture = TestBed.createComponent(DebugImageDisplay);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
