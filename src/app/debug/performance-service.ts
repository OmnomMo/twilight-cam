import { Service } from '@angular/core';

export interface PerformanceTrace {
	name: string;
	startTime: number;
	endTime: number | null;
	capturedTimes: TraceTime[];
}

export interface TraceTime {
	name: string;
	time: number;
}

@Service()
export class PerformanceService {

	private traces: Map<string, PerformanceTrace> = new Map();

	start(name: string): void {
		this.traces.set(name, {
			name,
			startTime: performance.now(),
			endTime: null,
			capturedTimes: []
		});
	}

	getString(name: string): string {
		const trace = this.traces.get(name);
		if (!trace) {
			throw new Error(`Trace '${name}' not found.`);
		}

		const elapsed = trace.endTime !== null
			? trace.endTime - trace.startTime
			: performance.now() - trace.startTime;

		return `Trace '${name}': ${elapsed.toFixed(2)} ms, Captured Times: [${trace.capturedTimes.map(t => `${t.name}: ${t.time.toFixed(2)} ms`).join(', ')}]`;
	}

	addCapturedTime(name: string, traceName: string): void {

		const trace = this.traces.get(name);
		if (!trace) {
			throw new Error(`Trace '${name}' not found.`);
		}
		if (trace.endTime !== null) {
			throw new Error(`Trace '${name}' has already ended.`);
		}

		let time = performance.now() - (this.traces.get(name)?.startTime ?? 0);
		trace.capturedTimes.push({ name: traceName, time });
	}

	get(name: string): PerformanceTrace | undefined {
		return this.traces.get(name);
	}

	stop(name: string): number {
		const trace = this.traces.get(name);
		if (!trace) {
			throw new Error(`Trace '${name}' not found.`);
		}
		if (trace.startTime === null) {
			throw new Error(`Trace '${name}' has not been started.`);
		}

		const elapsed = performance.now() - trace.startTime;
		trace.endTime = performance.now();

		return elapsed;
	}

	getElapsed(name: string): number {
		const trace = this.traces.get(name);
		if (!trace) {
			throw new Error(`Trace '${name}' not found.`);
		}
		if (trace.startTime === null) {
			throw new Error(`Trace '${name}' has not been started.`);
		}

		return performance.now() - trace.startTime;
	}
}
