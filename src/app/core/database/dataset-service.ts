import { Injectable } from '@angular/core';
import { Component, db, Descriptor } from '../database/game-database';

@Injectable({
	providedIn: 'root'
})
export class DatasetService {

	async importDataset(): Promise<void> {

		// Load component metadata
		const response = await fetch(
			'tile-data/components.json'
		);

		const components = await response.json();

		// Import component metadata
		await db.components.bulkPut(components);

		// Import ORB descriptors
		for (const component of components) {

			const descriptorResponse = await fetch(
				`tile-data/${component.recognition.descriptorFile}`
			);

			const buffer = await descriptorResponse.arrayBuffer();

			await db.descriptors.put({
				id: crypto.randomUUID(),
				componentId: component.id,
				width: component.recognition.imageWidth,
				height: component.recognition.imageHeight,
				data: new Uint8Array(buffer),
				keypoints: component.recognition.keypoints
			});
		}

		console.log('Dataset imported successfully');
	}

	async getTile(id: string) : Promise<Component | undefined> {
		return await db.components.get(id);
	}

	async getDescriptor(id: string) : Promise<Descriptor | undefined> {
		return await db.descriptors.where('componentId').equals(id).first();
	}

	getAllTiles() : Promise<Component[]> {
		return db.components.toArray();
	}
}