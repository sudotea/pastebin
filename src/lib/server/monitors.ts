import { monitorEventLoopDelay } from 'node:perf_hooks';
import { getDatabase } from './database/index.ts';
import { pingStorage } from './objectStorage.ts';

const eventLoopDelay = monitorEventLoopDelay({ resolution: 20 });
eventLoopDelay.enable();

export interface ServiceCheck {
	name: string;
	healthy: boolean;
	latencyMs: number | null;
	message: string | null;
}

async function runCheck(name: string, check: () => Promise<number>): Promise<ServiceCheck> {
	try {
		return { name, healthy: true, latencyMs: await check(), message: null };
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		return { name, healthy: false, latencyMs: null, message };
	}
}

async function pingDatabase(): Promise<number> {
	const database = await getDatabase();
	return database.ping();
}

async function getDatabaseName(): Promise<string> {
	try {
		return `Database (${(await getDatabase()).driverName})`;
	} catch {
		return 'Database';
	}
}

export async function checkServices(): Promise<ServiceCheck[]> {
	return Promise.all([
		runCheck(await getDatabaseName(), pingDatabase),
		runCheck('Image storage (S3 / RustFS)', pingStorage)
	]);
}

export function getProcessStatus() {
	const memory = process.memoryUsage();
	const status = {
		uptimeSeconds: Math.round(process.uptime()),
		nodeVersion: process.version,
		memory: {
			residentBytes: memory.rss,
			heapUsedBytes: memory.heapUsed,
			heapTotalBytes: memory.heapTotal
		},
		eventLoopDelayMs: {
			median: eventLoopDelay.percentile(50) / 1e6,
			p99: eventLoopDelay.percentile(99) / 1e6,
			max: eventLoopDelay.max / 1e6
		}
	};
	eventLoopDelay.reset();
	return status;
}
