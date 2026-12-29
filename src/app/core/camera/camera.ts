import {  } from '@angular/common';
import { Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';

@Component({
	imports: [],
	selector: 'app-camera',
	styleUrl: './camera.css',
	templateUrl: './camera.html',
})
export class Camera implements OnDestroy {

	@ViewChild('videoElement')
	videoElement!: ElementRef<HTMLVideoElement>;

	private cameraStream: MediaStream | null = null;

	cameraActive = false;
	cameraError = '';

	async startCamera(): Promise<void> {

		this.cameraError = '';

		// Check browser support
		if (!navigator.mediaDevices?.getUserMedia) {
			this.cameraError =
				'Camera access is not supported or HTTPS is required.';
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

			this.cameraActive = true;

			console.log('Camera started successfully');

		} catch (error) {

			console.error('Camera error:', error);

			if (error instanceof DOMException) {

				switch (error.name) {
					case 'NotAllowedError':
						this.cameraError = 'Camera permission denied.';
						break;

					case 'NotFoundError':
						this.cameraError = 'No camera found.';
						break;

					case 'NotReadableError':
						this.cameraError = 'Camera is already in use.';
						break;

					default:
						this.cameraError = `Camera error: ${error.message}`;
				}

			} else {
				this.cameraError = 'An unexpected camera error occurred.';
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

		this.cameraActive = false;

		console.log('Camera stopped');
	}

	ngOnDestroy(): void {
		this.stopCamera();
	}
}
