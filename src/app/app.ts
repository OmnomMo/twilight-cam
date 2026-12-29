import { Component, OnInit, inject } from '@angular/core';
import { DatasetService } from './core/database/dataset-service';
import { Camera } from './core/camera/camera';
import { RecognitionService } from './core/recognition-service';

@Component({
	selector: 'app-root',
	imports: [Camera],
	templateUrl: './app.html',
	styleUrl: './app.css'
})
export class App implements OnInit {
	title = 'TI4 Setup Assistant';

	private datasetService: DatasetService = inject(DatasetService)

	constructor(
		private recognition: RecognitionService
	) { }

	onVideoReady(video: HTMLVideoElement): void {
		this.recognition.start(video);
	}

	onCameraStopped(): void {
		this.recognition.stop();
	}



	async ngOnInit(): Promise<void> {

		try {

			console.log('Starting dataset test...');

			// 1. Import dataset into IndexedDB
			await this.datasetService.importDataset();

			// 2. Retrieve individual tiles
			const tile1 = await this.datasetService.getTile('tile_1');
			const tile2 = await this.datasetService.getTile('tile_2');
			const descriptors1 = await this.datasetService.getDescriptors('tile_1');

			// 3. Verify results
			console.log('Tile 1:', tile1);
			console.log('Tile 2:', tile2);
			console.log('Descriptors for Tile 1:', descriptors1);

			if (!tile1 || !tile2) {
				throw new Error('Could not retrieve tiles!');
			}

			console.log('SUCCESS: Database test completed!');

		} catch (error) {

			console.error('DATABASE TEST FAILED:', error);

		}
	}
}