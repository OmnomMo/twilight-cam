import { Service } from '@angular/core';

@Service()
export class MapImporterService {

	mapString = ''
	tileIds : string[] = [];

	isTileNeeded(tileId : string) : boolean {
		return this.tileIds.includes(tileId);
	}

	importMapString(mapString : string) : void {
		this.mapString = mapString;
		this.tileIds = this.getTileIds(mapString);
	}

	getTileIds(mapString : string) : string[] {
		let seperator = ' ';
		if (mapString.includes(',')) {
			seperator = ',';
		}
		return mapString.split(seperator).map(s => 'tile_' + s.split(':')[0]);
	}



}
