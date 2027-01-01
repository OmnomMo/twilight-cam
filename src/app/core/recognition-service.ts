import { inject, Injectable } from '@angular/core';
import { OpenCVService } from './opencv-service';
import { TileMatchingService } from './tile-matching-service';
import { PerformanceService } from '../debug/performance-service';
import { PreprocessingService } from './preprocessing-service';

@Injectable({
	providedIn: 'root'
})
export class RecognitionService {

	constructor(
		private openCV: OpenCVService
	) { }

	private isRunning = false;
	private intervalMs = 200; // Process every 200ms

	private tileMatchingService = inject(TileMatchingService);
	private preprocessingService = inject(PreprocessingService);
	private performanceService = inject(PerformanceService);

	async start(video: HTMLVideoElement): Promise<void> {

		if (this.isRunning) {
			return;
		}

		this.isRunning = true;

		while (this.isRunning) {

			const startTime = performance.now();
			this.performanceService.start('Recognition');

			try {

				await this.runRecognition(video);

			}
			catch (error) {
				console.error('Recognition error:', error);
			}

			// Wait until the next iteration
			const elapsed = performance.now() - startTime;
			const delay = Math.max(0, this.intervalMs - elapsed);

			await new Promise(resolve => setTimeout(resolve, delay));
		}
	}

	async runRecognition(video: HTMLVideoElement): Promise<void> {
		try {
			const result = this.extractORB(video);
			try {
				this.performanceService.addCapturedTime('Recognition', 'ORB Extraction');
				if (result) {
					console.log('Keypoints:', result.keypoints.size());
					await this.tileMatchingService.match(result.descriptors);
				}
				this.performanceService.addCapturedTime('Recognition', 'Tile Matching');
			} finally {
				result?.keypoints.delete();
				result?.descriptors.delete();
			}
		} finally {
			this.performanceService.stop('Recognition');
		}
	}

	stop(): void {
		this.isRunning = false;
	}


	async loadImage(path: string): Promise<any> {
		return new Promise((resolve, reject) => {
			const image = new Image();

			image.onload = () => {
				const mat = cv.imread(image);
				resolve(mat);
			};

			image.onerror = () => {
				reject(new Error('Could not load image'));
			};

			image.src = path;
		});
	}

	// The caller retains src and owns the returned keypoints and descriptors.
	extractORBFromMat(src: any) {
		let img: any;
		let orb: any;
		let mask: any;
		let keypoints: any;
		let descriptors: any;
		let transferred = false;
		try {
			const preprocessed = this.preprocessingService.preprocess(src);
			img = preprocessed.image;
			if (!preprocessed.success || !img) {
				return null;
			}

			orb = new cv.ORB(500, 1.2, 8, 31, 0, 2, cv.ORB_HARRIS_SCORE, 31, 7);
			mask = new cv.Mat();
			keypoints = new cv.KeyPointVector();
			descriptors = new cv.Mat();
			orb.detectAndCompute(img, mask, keypoints, descriptors);
			transferred = true;
			return { keypoints, descriptors };
		} catch (error) {
			console.error('ORB extraction error:', error);
			return null;
		} finally {
			img?.delete();
			mask?.delete();
			orb?.delete();
			if (!transferred) {
				keypoints?.delete();
				descriptors?.delete();
			}
		}
	}

	extractORB(video: HTMLVideoElement) {
		if (!this.openCV.isReady() ||
			video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
			video.videoWidth === 0 || video.videoHeight === 0) {
			return null;
		}

		const canvas = document.createElement('canvas');
		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			return null;
		}
		ctx.drawImage(video, 0, 0);
		const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
		const src = cv.matFromImageData(imageData);
		try {
			return this.extractORBFromMat(src);
		} finally {
			src.delete();
		}
	}
}
