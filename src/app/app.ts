import { Component } from '@angular/core';

@Component({
	selector: 'app-root',
	imports: [],
	templateUrl: './app.html',
	styleUrl: './app.css'
})
export class App {
	title = 'TI4 Setup Assistant';
	cameraStatus = 'Not initialized';

	testButton() {
		console.log('Button clicked!');
		this.cameraStatus = 'Button works!';
	}
}