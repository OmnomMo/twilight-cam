import { AfterViewInit, Component, DestroyRef, ElementRef, inject, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PreprocessingService } from '../../core/preprocessing-service';

@Component({
	imports: [],
	selector: 'app-debug-image-display',
	styleUrl: './debug-image-display.css',
	templateUrl: './debug-image-display.html',
})
export class DebugImageDisplay implements AfterViewInit {
	@ViewChild('debugCanvas')
	debugCanvas!: ElementRef<HTMLCanvasElement>;
	
	private preprocessingService = inject(PreprocessingService);
	private destroyRef = inject(DestroyRef);
	
	ngAfterViewInit(): void {
		this.preprocessingService.debugFrame$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(frame => {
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
