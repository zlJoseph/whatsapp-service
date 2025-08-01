import type { FileStoragePort } from 'src/domain/ports/output';
import type { Readable } from 'stream';
import fs from 'fs';
import path from 'path';

export class LocalStorage implements FileStoragePort {
	private isLocal = process.env.ENV === 'local';

	constructor() {}

	getStream(url: string): Promise<Readable> {
		const resolvedPath = path.resolve(url);

		if (!fs.existsSync(resolvedPath)) {
			throw new Error(`Archivo no encontrado: ${resolvedPath}`);
		}

		return Promise.resolve(fs.createReadStream(resolvedPath));
	}

	async getBuffer(url: string): Promise<Buffer> {
		const resolvedPath = path.resolve(url);

		if (!fs.existsSync(resolvedPath)) {
			throw new Error(`Archivo no encontrado: ${resolvedPath}`);
		}

		return fs.promises.readFile(resolvedPath);
	}
}
