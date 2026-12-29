import { Injectable } from '@angular/core';
import { OpenCVService } from './opencv-service';

@Injectable({
	providedIn: 'root'
})
export class RecognitionService {

	constructor(
		private openCV: OpenCVService
	) { }

	private processing = false;
	private animationFrameId: number | null = null;
	private lastProcessed = 0;

	start(video: HTMLVideoElement): void {

		this.processing = true;

		const process = (timestamp: number) => {

			if (!this.processing) return;

			if (timestamp - this.lastProcessed >= 200) {

				this.lastProcessed = timestamp;

				const result = this.extractORB(video);

				if (result) {
					console.log(
						'Keypoints:',
						result.keypoints.size()
					);

					result.keypoints.delete();
					result.descriptors.delete();
				}
			}

			this.animationFrameId =
				requestAnimationFrame(process);
		};

		this.animationFrameId =
			requestAnimationFrame(process);
	}

	stop(): void {

		this.processing = false;

		if (this.animationFrameId !== null) {
			cancelAnimationFrame(this.animationFrameId);
			this.animationFrameId = null;
		}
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

		// Convert to grayscale
		const gray = new cv.Mat();

		cv.cvtColor(
			src,
			gray,
			cv.COLOR_RGBA2GRAY
		);

		// Create ORB detector
		const orb = new cv.ORB(
			500,   // nfeatures
			1.2,   // scaleFactor
			8,     // nlevels
			15,    // edgeThreshold
			0,     // firstLevel
			2,     // WTA_K
			cv.ORB_HARRIS_SCORE,
			31,    // patchSize
			10     // fastThreshold
		);



		const keypoints = new cv.KeyPointVector();
		const descriptors = new cv.Mat();

		// Extract features
		orb.detectAndCompute(
			gray,
			new cv.Mat(),
			keypoints,
			descriptors
		);

		// Release temporary matrices
		src.delete();
		gray.delete();
		orb.delete();

		return {
			keypoints,
			descriptors
		};
	}
}