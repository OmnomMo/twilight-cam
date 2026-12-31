import { inject, Injectable } from '@angular/core';
import { OpenCVService } from './opencv-service';
import { TileMatchingService } from './tile-matching-service';
import { PerformanceService } from '../debug/performance-service';
import { PreprocessingResult, PreprocessingService } from './preprocessing-service';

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

		let testImage = await this.loadImage('assets/IMG_20261231_095329.jpg');

		const result = this.extractORB(video);
		// const result = this.extractORBFromMat(testImage);
		this.performanceService.addCapturedTime('Recognition', 'ORB Extraction');

		if (result) {
			console.log(
				'Keypoints:',
				result.keypoints.size()
			);

			await this.tileMatchingService.match(result.descriptors);

			result.keypoints.delete();
			result.descriptors.delete();
		}
		this.performanceService.addCapturedTime('Recognition', 'Tile Matching');
		this.performanceService.stop('Recognition');
		// console.log(this.performanceService.getString('Recognition'));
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

	extractORBFromMat(src: any) {

		let preprocessedResult : PreprocessingResult;

		try {
			preprocessedResult = this.preprocessingService.preprocess(src);
		} catch (error) {
			console.error('Preprocessing error:', error);
			return null;
		}

		let img = preprocessedResult.image;


		// Create ORB detector
		const orb = new cv.ORB(
			500,   // nfeatures
			1.2,   // scaleFactor
			8,     // nlevels
			31,    // edgeThreshold
			0,     // firstLevel
			2,     // WTA_K
			cv.ORB_HARRIS_SCORE,
			31,    // patchSize
			7     // fastThreshold
		);



		const keypoints = new cv.KeyPointVector();
		const descriptors = new cv.Mat();

		// Extract features
		orb.detectAndCompute(
			img,
			new cv.Mat(),
			keypoints,
			descriptors
		);

		// Release temporary matrices
		src.delete();
		img.delete();
		orb.delete();

		return {
			keypoints,
			descriptors
		};
	}

	extractORB(video: HTMLVideoElement) {

		if (!this.openCV.ready()) {
			return null;
		}

		const canvas = document.createElement('canvas');

		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;

		const ctx = canvas.getContext('2d')!;

		ctx.drawImage(video, 0, 0);

		const imageData = ctx.getImageData(
			0, 0,
			canvas.width,
			canvas.height
		);

		const src = cv.matFromImageData(imageData);

		// Make sure the video is ready
		if (
			video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
			video.videoWidth === 0
		) {
			return null;
		}

		const capture = new cv.VideoCapture(video);
		capture.read(src);

		return this.extractORBFromMat(src);
	}
}