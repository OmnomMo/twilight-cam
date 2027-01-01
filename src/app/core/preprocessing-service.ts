import { Service } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface PreprocessingResult {
	success: boolean;
	image?: any; // OpenCV Mat
	corners?: any[]; // Array of corner points
}


interface Point {
	x: number;
	y: number;
}

@Service()
export class PreprocessingService {

	private debugFrameSubject =
		new BehaviorSubject<any | null>(null);

	debugFrame$ = this.debugFrameSubject.asObservable();

	preprocess(
		frame: any // OpenCV Mat
	): PreprocessingResult {

		let img = frame; //cv.Mat

		const resized = this.resizeImage(img, 920);

		const gray = new cv.Mat();
		let result;

		cv.cvtColor(
			resized,
			gray,
			cv.COLOR_RGBA2GRAY
		);


		const blurred = new cv.Mat();

		// const detectedCorners = new cv.MatVector();
		try {

			const kernelSize = new cv.Size(5, 5);

			cv.GaussianBlur(
				gray,
				blurred,
				kernelSize,
				1.5
			);

			let polygonResult = this.findPolygon(blurred);

			if (polygonResult.success) {
				const transformed = this.transformTile(
					gray,
					polygonResult.corners
				);
				result = transformed.clone();
				this.debugFrameSubject.next(result);
				transformed.delete();
			} else {
				result = gray.clone();
				this.debugFrameSubject.next(result);
			}

		} catch (error) {
			console.error('Error during polygon detection:', error);
			return {
				success: false,
				image: result,
				corners: []
			};
		} finally {
			blurred.delete();
			gray.delete();
			resized.delete();
		}


		return {
			success: true,
			image: result,
			corners: [],
		};
	}

	findPolygon(img: any) {


		const edges = new cv.Mat();
		const contours = new cv.MatVector();
		const hierarchy = new cv.Mat();

		const debugFrame = img.clone();

		let found = false;
		let corners: any[] = [];

		try {
			cv.Canny(img, edges, 60, 180);

			cv.findContours(
				edges,
				contours,
				hierarchy,
				cv.RETR_EXTERNAL,
				cv.CHAIN_APPROX_SIMPLE
			);

			console.log('Contours:', contours.size());

			for (let i = 0; i < contours.size(); i++) {



				const contour = contours.get(i);

				const area = cv.contourArea(contour);

				//filter out small contours
				if (area < img.cols * img.rows * 0.02) {
					continue;
				}

				const approx = new cv.Mat();

				try {
					const perimeter = cv.arcLength(
						contour,
						true
					);

					cv.approxPolyDP(
						contour,
						approx,
						0.04 * perimeter,
						true
					);

					// cv.drawContours(
					// 	debugFrame,
					// 	contours,
					// 	i,
					// 	new cv.Scalar(255, 0, 0, 255),
					// 	19
					// );

					if (
						approx.rows === 6 &&
						cv.isContourConvex(approx)
					) {
						const detectedPolygon = new cv.MatVector();
						detectedPolygon.push_back(approx);

						cv.polylines(
							debugFrame,
							detectedPolygon,
							true,
							new cv.Scalar(0),
							3
						);

						detectedPolygon.delete();

						for (let j = 0; j < approx.rows; j++) {
							const point = approx.intPtr(j, 0);

							corners.push(
								new cv.Point(point[0], point[1])
							);
						}

						found = true;
						console.log('Hexagon found!');
						break;
					}

				} finally {
					contour.delete();
					approx.delete();
				}
			}

			this.debugFrameSubject.next(debugFrame);

			return {
				success: found,
				image: found ? debugFrame : img,
				corners
			};

		} catch (error) {
			debugFrame.delete();

			console.error('Polygon detection error:', error);

			return {
				success: false,
				image: img,
				corners: []
			};

		} finally {
			edges.delete();
			contours.delete();
			hierarchy.delete();
		}
	}

	transformTile(img: any, corners: Point[]) {

		const width = 400;
		const height = 346;

		// Normalize detected corner ordering
		const normalized = this.normalizeCorners(corners);

		// Source corners: top-left, top-right,
		// bottom-right, bottom-left
		const srcPoints = cv.matFromArray(
			4,
			1,
			cv.CV_32FC2,
			[
				normalized[0].x, normalized[0].y,
				normalized[1].x, normalized[1].y,
				normalized[3].x, normalized[3].y,
				normalized[4].x, normalized[4].y
			]
		);

		// Target corners
		const dstPoints = cv.matFromArray(
			4,
			1,
			cv.CV_32FC2,
			[
				100, 8,
				300, 8,
				300, 338,
				100, 338
			]
		);

		const transform = cv.getPerspectiveTransform(
			srcPoints,
			dstPoints
		);

		const result = new cv.Mat();

		cv.warpPerspective(
			img,
			result,
			transform,
			new cv.Size(width, height),
			cv.INTER_LINEAR,
			cv.BORDER_CONSTANT,
			new cv.Scalar(0, 0, 0, 255)
		);

		srcPoints.delete();
		dstPoints.delete();
		transform.delete();

		return result;
	}

	private resizeImage(
		img: any, // OpenCV Mat
		maxDimension: number = 640
	) {

		const scale = Math.min(
			1,
			maxDimension / Math.max(img.cols, img.rows)
		);

		const resized = new cv.Mat();

		cv.resize(
			img,
			resized,
			new cv.Size(
				Math.round(img.cols * scale),
				Math.round(img.rows * scale)
			),
			0,
			0,
			cv.INTER_AREA
		);

		return resized;
	}

	private normalizeCorners(points: Point[]): Point[] {
		const clockwise = this.orderCornersClockwise(points);
		return this.rotateCornersToTopLeft(clockwise);
	}

	private rotateCornersToTopLeft(points: Point[]): Point[] {
		const startIndex = points.reduce(
			(bestIndex, point, index, array) =>
				point.x + point.y < array[bestIndex].x + array[bestIndex].y
					? index
					: bestIndex,
			0
		);

		return [
			...points.slice(startIndex),
			...points.slice(0, startIndex)
		];
	}

	private orderCornersClockwise(points: Point[]): Point[] {
		const center = points.reduce(
			(acc, p) => ({
				x: acc.x + p.x / points.length,
				y: acc.y + p.y / points.length
			}),
			{ x: 0, y: 0 }
		);

		return [...points].sort((a, b) => {
			const angleA = Math.atan2(a.y - center.y, a.x - center.x);
			const angleB = Math.atan2(b.y - center.y, b.x - center.x);

			return angleA - angleB;
		});
	}
}
