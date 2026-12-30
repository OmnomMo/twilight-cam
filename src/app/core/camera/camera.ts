import { } from '@angular/common';
import { Component, ElementRef, EventEmitter, OnDestroy, OnInit, Output, signal, ViewChild } from '@angular/core';

@Component({
	imports: [],
	selector: 'app-camera',
	styleUrl: './camera.css',
	templateUrl: './camera.html',
})
export class Camera implements OnDestroy, OnInit {
	ngOnInit(): void {
		this.startCamera();
	}

	@ViewChild('videoElement')
	videoElement!: ElementRef<HTMLVideoElement>;

	private cameraStream: MediaStream | null = null;

	cameraActive = signal(false);
	cameraError = signal('');

	@Output()
	videoReady = new EventEmitter<HTMLVideoElement>();

	@Output()
	cameraStopped = new EventEmitter<void>();

	get video(): HTMLVideoElement | null {
		return this.videoElement?.nativeElement ?? null;
	}

	async startCamera(): Promise<void> {

		this.cameraError.set('');

		// Check browser support
		if (!navigator.mediaDevices?.getUserMedia) {
			this.cameraError.set(
				'Camera access is not supported or HTTPS is required.'
			);
			return;
		}

		try {

			const constraints: MediaStreamConstraints = {
				audio: false,
				video: {
					facingMode: { ideal: 'environment' },
					width: { ideal: 1280 },
					height: { ideal: 720 }
				}
			};

			// Request camera access
			this.cameraStream =
				await navigator.mediaDevices.getUserMedia(constraints);

			// Connect stream to video element
			const video = this.videoElement.nativeElement;

			video.srcObject = this.cameraStream;

			await video.play();

			video.width = video.videoWidth;
			video.height = video.videoHeight;

			this.cameraActive.set(true);

			this.videoReady.emit(video);

			console.log('Camera started successfully');

		} catch (error) {

			console.error('Camera error:', error);

			if (error instanceof DOMException) {

				switch (error.name) {
					case 'NotAllowedError':
						this.cameraError.set('Camera permission denied.');
						break;

					case 'NotFoundError':
						this.cameraError.set('No camera found.');
						break;

					case 'NotReadableError':
						this.cameraError.set('Camera is already in use.');
						break;

					default:
						this.cameraError.set(`Camera error: ${error.message}`);
				}

			} else {
				this.cameraError.set('An unexpected camera error occurred.');
			}

			this.stopCamera();
		}
	}

	stopCamera(): void {

		if (this.cameraStream) {

			this.cameraStream.getTracks().forEach(track => {
				track.stop();
			});

			this.cameraStream = null;
		}

		if (this.videoElement) {
			this.videoElement.nativeElement.srcObject = null;
		}

		this.cameraActive.set(false);
		console.log('Camera stopped');
		this.cameraStopped.emit();
	}

	ngOnDestroy(): void {
		this.stopCamera();
	}
}
