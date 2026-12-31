import { Component, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { PreprocessingService } from '../../core/preprocessing-service';

@Component({
	imports: [],
	selector: 'app-debug-image-display',
	styleUrl: './debug-image-display.css',
	templateUrl: './debug-image-display.html',
})
export class DebugImageDisplay implements OnInit{
	@ViewChild('debugCanvas')
	debugCanvas!: ElementRef<HTMLCanvasElement>;
	
	private preprocessingService = inject(PreprocessingService);
	
	ngOnInit(): void {
		this.preprocessingService.debugFrame$.subscribe(frame => {
			if (frame) {
				this.displayDebugFrame(frame);
			}
		});
	}
	
	private displayDebugFrame(frame: any) {
		cv.imshow(
			this.debugCanvas.nativeElement,
			frame
		);
	}
}
