import { Component, OnInit, inject } from '@angular/core';
import { DatasetService } from './core/database/dataset-service';
import { Camera } from './core/camera/camera';
import { RecognitionService } from './core/recognition-service';
import { TileMatchingService } from './core/tile-matching-service';
import { MatchPanel } from './core/match-panel/match-panel';
import { MapInput } from './map-input/map-input';
import { MapImporterService } from './map-importer-service';
import { DebugImageDisplay } from './debug/debug-image-display/debug-image-display';

@Component({
	selector: 'app-root',
	imports: [Camera, MatchPanel, MapInput, DebugImageDisplay],
	templateUrl: './app.html',
	styleUrl: './app.css'
})
export class App implements OnInit {
	title = 'TI4 Setup Assistant';

	private datasetService: DatasetService = inject(DatasetService)
	private tileMatchingService = inject(TileMatchingService);
	private recognitionService = inject(RecognitionService);
	private mapImporterService = inject(MapImporterService);


	onVideoReady(video: HTMLVideoElement): void {
		this.recognitionService.start(video);
	}

	onCameraStopped(): void {
		this.recognitionService.stop();
	}

	testTileMatching(): void {
		this.tileMatchingService.topMatch$.subscribe(match => {

			if (match) {
				console.log('New top match found with score:', match.score);
				console.log(match.tileMetadata);
			}

		});
	}

	async ngOnInit(): Promise<void> {

		this.testTileMatching();
		try {

			console.log('Starting dataset test...');

			// 1. Import dataset into IndexedDB
			await this.datasetService.importDataset();

			// 2. Retrieve individual tiles
			const tile1 = await this.datasetService.getTile('tile_1');
			const tile2 = await this.datasetService.getTile('tile_2');
			const descriptors1 = await this.datasetService.getDescriptor('tile_1');

			// 3. Verify results
			console.log('Tile 1:', tile1);
			console.log('Tile 2:', tile2);
			console.log('Descriptor for Tile 1:', descriptors1);

			if (!tile1 || !tile2) {
				throw new Error('Could not retrieve tiles!');
			}

			console.log('SUCCESS: Database test completed!');

		} catch (error) {

			console.error('DATABASE TEST FAILED:', error);

		}
	}
}