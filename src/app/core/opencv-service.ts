import { Injectable } from '@angular/core';


@Injectable({
	providedIn: 'root'
})
export class OpenCVService {

	private readyPromise: Promise<void>;

	constructor() {
		this.readyPromise = new Promise((resolve) => {

			const checkReady = () => {

				if (
					typeof cv !== 'undefined' &&
					cv.Mat
				) {
					resolve();
				} else {
					setTimeout(checkReady, 100);
				}

			};

			checkReady();
		});
	}

	async ready(): Promise<void> {
		await this.readyPromise;
	}

	isReady(): boolean {
		return typeof cv !== 'undefined' && !!cv.Mat;
	}
}
