import Dexie, { Table } from 'dexie';

export interface Component {
	id: string;
	type: 'system' | 'card';
	name: string;
	metadata: any;
	searchText: string[];
}

export interface Descriptor {
  id: string;
  componentId: string;

  width: number;
  height: number;

  data: Uint8Array;

  keypoints: {
    x: number;
    y: number;
    size: number;
    angle: number;
  }[];
}

export class GameDatabase extends Dexie {
	components!: Table<Component, string>;
	descriptors!: Table<Descriptor, string>;

	constructor() {
		super('TwilightCamDB');

		this.version(1).stores({
			components: 'id, type, name',
				descriptors: 'id, componentId',
		});
	}
}

export const db = new GameDatabase();
