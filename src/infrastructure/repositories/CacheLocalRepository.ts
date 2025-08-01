import type { CachePort } from 'src/domain/ports/output';

export class CacheLocalRepository implements CachePort {
	private readonly uuid = 'generic';
	private readonly numbers = [''];
	private readonly pathCSV = 'C:/Personal/Proyectos/campaña/Contactos - Test.csv';
	private readonly pathZip = 'c:/Personal/Proyectos/campaña/imagenes.zip';
	private flowToken = 'temp';
	private active = true;
	constructor() {}

	get<T>(key: string): Promise<T | null> {
		if (key.startsWith('ws-token-lookup:')) {
			this.flowToken = key.split('ws-token-lookup:')[1];
			return Promise.resolve(this.uuid as T);
		}

		if (key.startsWith('ws-login:')) {
			return Promise.resolve({
				Token: this.flowToken,
				WhatsAppNumbers: this.numbers,
				UploadedCSVName: '',
				UploadedCSVUrl: this.pathCSV,
				UploadedZipName: '',
				UploadedZipUrl: this.pathZip,
				Active: this.active,
			} as T);
		}
		return Promise.resolve(null);
	}

	set<T>(key: string, value: T): Promise<void> {
		if (key.startsWith('ws-token-lookup:')) {
			this.active = value as boolean;
		}

		return Promise.resolve();
	}

	async del(key: string): Promise<void> {
		if (key === 'a') {
			this.active = false;
		}
		return Promise.resolve();
	}
}
