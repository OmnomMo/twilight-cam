import { TestBed } from '@angular/core/testing';
import { TileMatchingService } from './tile-matching-service';

describe('TileMatchingService', () => {
  let service: TileMatchingService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TileMatchingService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
