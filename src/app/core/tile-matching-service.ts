import { inject, Injectable, Service } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DatasetService } from './database/dataset-service';
import { OpenCVService } from './opencv-service';
import { Descriptor } from './database/game-database';
import { PerformanceService } from '../debug/performance-service';


export interface TileMatch {
	tileId: string;
	tileMetadata: any;
	score: number;
	goodMatches: number;
}


@Injectable({
	providedIn: 'root',
})
export class TileMatchingService {
	// Current top three matches
	private _matches: TileMatch[] = [];

	private datasetService = inject(DatasetService);
	private performanceService = inject(PerformanceService);

	get matches(): TileMatch[] {
		return this._matches;
	}

	// Emits whenever the best match changes
	private topMatchSubject =
		new BehaviorSubject<TileMatch | null>(null);

	topMatch$ = this.topMatchSubject.asObservable();

	private descriptorToMat(descriptor: Descriptor): any {

		const descriptorSize = 32;

		const keypointCount = descriptor.keypoints.length;

		// Validate descriptor data
		if (descriptor.data.length !== keypointCount * descriptorSize) {
			throw new Error(
				`Invalid descriptor data for ${descriptor.componentId}`
			);
		}

		// Create OpenCV matrix
		const mat = new cv.Mat(
			keypointCount,
			descriptorSize,
			cv.CV_8UC1
		);

		// Copy descriptor data into OpenCV memory
		mat.data.set(descriptor.data);

		return mat;
	}

	async match(cameraDescriptors: any): Promise<void> {

		console.log('Matching descriptors...');
		// Retrieve all tile descriptors
		const tiles = await this.datasetService.getAllTiles();
		this.performanceService.addCapturedTime('Recognition', 'Retrieve Tiles');

		const results: TileMatch[] = [];

		for (const tile of tiles) {


			const score = this.compareDescriptors(
				cameraDescriptors,
				await this.datasetService.getDescriptor(tile.id)
			);

			results.push({
				tileId: tile.id,
				tileMetadata: tile.metadata,
				score: score,
				goodMatches: score
			});
		}

		// Sort by descending similarity
		results.sort((a, b) => b.score - a.score);

		// Keep only the three best matches
		this._matches = results.slice(0, 3);

		console.log('Top matches:', this._matches);

		// Check whether the best match changed
		const newTopMatch = this._matches[0] ?? null;
		const previousTopMatch = this.topMatchSubject.value;

		if (newTopMatch?.tileId !== previousTopMatch?.tileId) {
			this.topMatchSubject.next(newTopMatch);
		}
	}


	private compareDescriptors(
		camera: any,
		reference: any
	): number {
		let referenceMat = this.descriptorToMat(reference);

		this.performanceService.addCapturedTime('Recognition', 'Start Compare Descriptors');

		// No descriptors available
		if (
			camera.empty() ||
			referenceMat.empty() ||
			camera.rows === 0 ||
			referenceMat.rows === 0
		) {
			return 0;
		}

		// Create matcher using Hamming distance
		const matcher = new cv.BFMatcher(
			cv.NORM_HAMMING,
			false
		);

		const matches = new cv.DMatchVectorVector();

		
		this.performanceService.addCapturedTime('Recognition', 'Setup Matcher');

		try {
			// Find two nearest matches for each camera descriptor
			matcher.knnMatch(
				camera,
				referenceMat,
				matches,
				2
			);

			let goodMatches = 0;

			const ratioThreshold = 0.75;

			for (let i = 0; i < matches.size(); i++) {

				const pair = matches.get(i);

				if (pair.size() < 2) {
					continue;
				}

				const best = pair.get(0);
				const secondBest = pair.get(1);

				// Lowe's ratio test
				if (best.distance < ratioThreshold * secondBest.distance) {
					goodMatches++;
				}

				pair.delete();
			}

			
		this.performanceService.addCapturedTime('Recognition', 'Matches Found');

			return goodMatches / referenceMat.rows;

		} finally {
			matches.delete();
			matcher.delete();
		}
		return 0;
	}
}
