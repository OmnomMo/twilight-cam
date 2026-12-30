import { Component, inject, OnInit, signal } from '@angular/core';
import { TileMatch, TileMatchingService } from '../tile-matching-service';
import { MapImporterService } from '../../map-importer-service';

@Component({
  imports: [],
  selector: 'app-match-panel',
  styleUrl: './match-panel.css',
  templateUrl: './match-panel.html',
})
export class MatchPanel implements OnInit {
	
	tileMatchingService = inject(TileMatchingService);
	mapImporterService = inject(MapImporterService);

	tileMatch = signal<TileMatch | null>(null);
	tileInMapString = signal<boolean>(false);

	
	ngOnInit(): void {
		this.testTileMatching();
	}

	testTileMatching(): void {
		this.tileMatchingService.topMatch$.subscribe(match => {

			if (match) {

				if (match.tileId != this.tileMatch()?.tileId && match.score < 0.05) {
					this.tileMatch.set(null);
					this.tileInMapString.set(false);
				}

				if (match.tileId != this.tileMatch()?.tileId && match.score >= 0.05) {
					this.tileMatch.set(match);
					if (this.mapImporterService.isTileNeeded(match.tileId)) {
						this.tileInMapString.set(true);
					} else {
						this.tileInMapString.set(false);
					}
				}
			}

		});
	}
}
