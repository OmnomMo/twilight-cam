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
