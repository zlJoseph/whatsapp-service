export interface FileStoragePort {
	getBuffer(url: string): Promise<Buffer>;
	getStream(url: string): Promise<NodeJS.ReadableStream>;
}
