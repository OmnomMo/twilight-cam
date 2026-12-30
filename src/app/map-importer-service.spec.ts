import { TestBed } from '@angular/core/testing';
import { MapImporterService } from './map-importer-service';

describe('MapImporterService', () => {
  let service: MapImporterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MapImporterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
