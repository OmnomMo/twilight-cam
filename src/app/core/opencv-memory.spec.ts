import { RecognitionService } from './recognition-service';
import { OpenCVService } from './opencv-service';
import { PreprocessingService } from './preprocessing-service';
import { TestBed } from '@angular/core/testing';
import { TileMatchingService } from './tile-matching-service';
import { DatasetService } from './database/dataset-service';
import { PerformanceService } from '../debug/performance-service';

describe('OpenCV resource ownership', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('releases rejected contours and the previous debug snapshot', () => {
    const allocated: Handle[] = [];
    class Handle {
      deleted = false;
      cols = 100;
      rows = 100;
      constructor() { allocated.push(this); }
      clone() { return new Handle(); }
      delete() { expect(this.deleted).toBe(false); this.deleted = true; }
    }
    class Contours extends Handle {
      size() { return 2; }
      get() { return new Handle(); }
    }
    vi.stubGlobal('cv', {
      Mat: Handle, MatVector: Contours,
      Canny: () => {}, findContours: () => {}, contourArea: () => 1,
    });
    const service = new PreprocessingService();
    const input = new Handle();
    expect(service.findPolygon(input).success).toBe(false);
    const first = (service as any).debugFrameSubject.value as Handle;
    expect(first.deleted).toBe(false);
    service.findPolygon(input);
    expect(first.deleted).toBe(true);
    service.ngOnDestroy();
    expect(allocated.filter(handle => !handle.deleted)).toEqual([input]);
    input.delete();
  });

  it('releases preprocessing temporaries when color conversion fails', () => {
    const handles: { deleted: boolean }[] = [];
    class Mat {
      cols = 100;
      rows = 100;
      deleted = false;
      constructor() { handles.push(this); }
      delete() { this.deleted = true; }
    }
    vi.stubGlobal('cv', {
      Mat, Size: class {}, resize: () => {},
      cvtColor: () => { throw new Error('conversion failed'); },
    });
    const service = new PreprocessingService();
    const input = new Mat();
    expect(service.preprocess(input).success).toBe(false);
    expect(handles.filter(handle => !handle.deleted)).toEqual([input]);
    service.ngOnDestroy();
  });

  it('releases reference matrices when descriptors are empty or matching fails', () => {
    const matrices: { deleted: boolean }[] = [];
    class Mat {
      deleted = false;
      rows = 1;
      data = { set: () => {} };
      constructor() { matrices.push(this); }
      empty() { return false; }
      delete() { this.deleted = true; }
    }
    class Matcher {
      deleted = false;
      knnMatch() { throw new Error('matching failed'); }
      delete() { this.deleted = true; }
    }
    class Matches {
      delete() {}
    }
    vi.stubGlobal('cv', { Mat, BFMatcher: Matcher, DMatchVectorVector: Matches });
    TestBed.configureTestingModule({
      providers: [
        { provide: DatasetService, useValue: {} },
        { provide: PerformanceService, useValue: { addCapturedTime: () => {} } },
      ],
    });
    const service = TestBed.inject(TileMatchingService) as any;
    const reference = { keypoints: [1], data: new Uint8Array(32) };
    expect(service.compareDescriptors({ empty: () => true }, reference)).toBe(0);
    expect(() => service.compareDescriptors({ empty: () => false, rows: 1 }, reference))
      .toThrow('matching failed');
    expect(matrices.every(mat => mat.deleted)).toBe(true);
  });

  it('releases ORB outputs if tile matching rejects', async () => {
    const keypoints = { size: () => 1, delete: vi.fn() };
    const descriptors = { delete: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: OpenCVService, useValue: {} },
        { provide: PreprocessingService, useValue: {} },
        { provide: TileMatchingService, useValue: {
          match: () => Promise.reject(new Error('matching failed')),
        } },
        { provide: PerformanceService, useValue: { addCapturedTime: () => {}, stop: () => {} } },
      ],
    });
    const service = TestBed.inject(RecognitionService);
    vi.spyOn(service, 'extractORB').mockReturnValue({ keypoints, descriptors });
    await expect(service.runRecognition({} as HTMLVideoElement)).rejects.toThrow('matching failed');
    expect(keypoints.delete).toHaveBeenCalledOnce();
    expect(descriptors.delete).toHaveBeenCalledOnce();
  });

  it('releases short match vectors on the skipped path', () => {
    const pair = { size: () => 1, delete: vi.fn() };
    const referenceMat = { rows: 1, empty: () => false, delete: vi.fn() };
    vi.stubGlobal('cv', {
      BFMatcher: class { knnMatch() {} delete() {} },
      DMatchVectorVector: class { size() { return 1; } get() { return pair; } delete() {} },
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: DatasetService, useValue: {} },
        { provide: PerformanceService, useValue: { addCapturedTime: () => {} } },
      ],
    });
    const service = TestBed.inject(TileMatchingService) as any;
    vi.spyOn(service, 'descriptorToMat').mockReturnValue(referenceMat);
    expect(service.compareDescriptors({ rows: 1, empty: () => false }, {})).toBe(0);
    expect(pair.delete).toHaveBeenCalledOnce();
    expect(referenceMat.delete).toHaveBeenCalledOnce();
  });
});
