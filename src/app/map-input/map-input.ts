import { Component, inject } from '@angular/core';
import { MapImporterService } from '../map-importer-service';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
	imports: [ReactiveFormsModule],
	selector: 'app-map-input',
	styleUrl: './map-input.css',
	templateUrl: './map-input.html',
})
export class MapInput {
	enterTestMapString() {
		const testMapString = `116 74 42 104 41 110 100 39 98 50 65 64 99 71 97 26 66 63 35 76 101 77 75 109 78 62 24 30 114 47 20 48 102 49 103 60 0 23 68 0 69 113 0 107 72 0 67 46 0 26 34 0 111 44 0 28 37 0 1 57`;
		this.mapForm.controls.mapString.setValue(testMapString);
	}
	mapImporterService = inject(MapImporterService);

	mapForm = new FormGroup({
		mapString: new FormControl('', {
			nonNullable: true,
			validators: [Validators.required]
		})
	});

	onSubmit(): void {
		if (this.mapForm.invalid) {
			return;
		}

		const mapString = this.mapForm.controls.mapString.value;

		this.mapImporterService.importMapString(mapString);

		this.mapForm.reset();
	}
}
