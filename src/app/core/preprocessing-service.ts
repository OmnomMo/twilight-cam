import { OnDestroy, Service } from '@angular/core';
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
export class PreprocessingService implements OnDestroy {

	private debugFrameSubject =
		new BehaviorSubject<any | null>(null);

	debugFrame$ = this.debugFrameSubject.asObservable();

	// The stream owns its current Mat. Subscribers may use it synchronously,
	// and must clone it if they need to retain it after the next emission.
	private publishDebugFrame(frame: any): void {
		const snapshot = frame.clone();
		const previous = this.debugFrameSubject.value;
		this.debugFrameSubject.next(snapshot);
		previous?.delete();
	}

	ngOnDestroy(): void {
		const current = this.debugFrameSubject.value;
		this.debugFrameSubject.next(null);
		current?.delete();
		this.debugFrameSubject.complete();
	}

	// frame is borrowed. The caller owns the returned image.
	preprocess(frame: any): PreprocessingResult {
		let resized: any;
		let gray: any;
		let blurred: any;
		let transformed: any;
		let resizedTransformed: any;
		let result: any;
		try {
			resized = this.resizeImage(frame);
			gray = new cv.Mat();
			cv.cvtColor(resized, gray, cv.COLOR_RGBA2GRAY);
			blurred = new cv.Mat();
			cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 1.5);

			const polygon = this.findPolygon(blurred);
			if (polygon.success) {
				transformed = this.transformTile(gray, polygon.corners);
				resizedTransformed = this.resizeImage(transformed, 256);
				result = resizedTransformed.clone();
			} else {
				result = gray.clone();
			}
			this.publishDebugFrame(result);
			return { success: true, image: result, corners: [] };
		} catch (error) {
			result?.delete();
			console.error('Preprocessing error:', error);
			return { success: false, corners: [] };
		} finally {
			resizedTransformed?.delete();
			transformed?.delete();
			blurred?.delete();
			gray?.delete();
			resized?.delete();
		}
	}

	findPolygon(img: any): { success: boolean; corners: Point[] } {
		let edges: any;
		let contours: any;
		let hierarchy: any;
		let debugFrame: any;
		try {
			edges = new cv.Mat();
			contours = new cv.MatVector();
			hierarchy = new cv.Mat();
			debugFrame = img.clone();
			cv.Canny(img, edges, 60, 180);
			cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

			const corners: Point[] = [];
			for (let i = 0; i < contours.size(); i++) {
				const contour = contours.get(i);
				let approx: any;
				let detectedPolygon: any;
				try {
					if (cv.contourArea(contour) < img.cols * img.rows * 0.02) {
						continue;
					}
					approx = new cv.Mat();
					cv.approxPolyDP(contour, approx, 0.04 * cv.arcLength(contour, true), true);
					if (approx.rows === 6 && cv.isContourConvex(approx)) {
						detectedPolygon = new cv.MatVector();
						detectedPolygon.push_back(approx);
						cv.polylines(debugFrame, detectedPolygon, true, new cv.Scalar(0), 3);
						for (let j = 0; j < approx.rows; j++) {
							const point = approx.intPtr(j, 0);
							corners.push({ x: point[0], y: point[1] });
						}
						break;
					}
				} finally {
					detectedPolygon?.delete();
					approx?.delete();
					contour.delete();
				}
			}
			this.publishDebugFrame(debugFrame);
			return { success: corners.length > 0, corners };
		} catch (error) {
			console.error('Polygon detection error:', error);
			return { success: false, corners: [] };
		} finally {
			debugFrame?.delete();
			hierarchy?.delete();
			contours?.delete();
			edges?.delete();
		}
	}

	transformTile(img: any, corners: Point[]) {
		const normalized = this.normalizeCorners(corners);
		let srcPoints: any;
		let dstPoints: any;
		let transform: any;
		let result: any;
		try {
			srcPoints = cv.matFromArray(4, 1, cv.CV_32FC2, [
				normalized[0].x, normalized[0].y,
				normalized[1].x, normalized[1].y,
				normalized[3].x, normalized[3].y,
				normalized[4].x, normalized[4].y
			]);
			dstPoints = cv.matFromArray(4, 1, cv.CV_32FC2, [100, 8, 300, 8, 300, 338, 100, 338]);
			transform = cv.getPerspectiveTransform(srcPoints, dstPoints);
			result = new cv.Mat();
			cv.warpPerspective(img, result, transform, new cv.Size(400, 346),
				cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(0, 0, 0, 255));
			return result;
		} catch (error) {
			result?.delete();
			throw error;
		} finally {
			transform?.delete();
			dstPoints?.delete();
			srcPoints?.delete();
		}
	}

	private resizeImage(img: any, maxDimension: number = 640) {
		const scale = Math.min(1, maxDimension / Math.max(img.cols, img.rows));
		const resized = new cv.Mat();
		try {
			cv.resize(img, resized, new cv.Size(
				Math.round(img.cols * scale), Math.round(img.rows * scale)
			), 0, 0, cv.INTER_AREA);
			return resized;
		} catch (error) {
			resized.delete();
			throw error;
		}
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
