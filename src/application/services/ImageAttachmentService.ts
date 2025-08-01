import unzipper from 'unzipper';

export class ImageAttachmentService {
	async extractImages(zipBuffer: Buffer): Promise<Map<string, Buffer>> {
		const imageMap = new Map<string, Buffer>();
		const zip = await unzipper.Open.buffer(zipBuffer);

		for (const file of zip.files) {
			if (!/\.(jpg|jpeg|png)$/i.test(file.path)) continue;

			const chunks: Uint8Array[] = [];
			for await (const chunk of file.stream()) {
				chunks.push(chunk as Uint8Array);
			}

			imageMap.set(file.path, Buffer.concat(chunks));
		}

		return imageMap;
	}
}
