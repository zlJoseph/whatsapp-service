import type { FileStoragePort } from 'src/domain/ports/output';
import type { Readable } from 'stream';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { fromIni } from '@aws-sdk/credential-provider-ini';

export class S3Storage implements FileStoragePort {
	private isLocal = process.env.ENV === 'local';
	private s3: S3Client;
	private bucket: string;

	constructor(bucket: string) {
		this.s3 = new S3Client({
			region: process.env.AWS_REGION || 'us-east-1',
			credentials: this.isLocal ? fromIni({ profile: 'dev' }) : undefined,
		});
		this.bucket = bucket;
	}

	async getStream(url: string): Promise<Readable> {
		const key = this.extractKeyFromUrl(url);
		const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
		const response = await this.s3.send(command);
		return response.Body as Readable;
	}

	async getBuffer(url: string): Promise<Buffer> {
		const key = this.extractKeyFromUrl(url);
		const stream = await this.getStream(key);
		const chunks: Buffer[] = [];
		for await (const chunk of stream) {
			chunks.push(chunk as Buffer);
		}
		return Buffer.concat(chunks);
	}

	private extractKeyFromUrl(url: string): string {
		return decodeURIComponent(new URL(url).pathname.slice(1));
	}
}
