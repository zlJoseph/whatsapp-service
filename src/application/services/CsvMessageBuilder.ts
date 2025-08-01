import { parse } from 'fast-csv';
import type { MessagePayload } from 'src/domain/ports/output';

export class CsvMessageBuilder {
	async buildMessages(stream: NodeJS.ReadableStream, template: string): Promise<MessagePayload[]> {
		const messages: MessagePayload[] = [];

		return new Promise((resolve, reject) => {
			stream
				.pipe(parse({ headers: true }))
				.on('data', (row: Record<string, string>) => {
					const message = template.replace(/\$(\w+)/g, (_, key: string) => row[key] ?? '');
					messages.push({
						message,
						numero: row.Numero,
						withImage: false,
						image: null,
					});
				})
				.on('end', () => resolve(messages))
				.on('error', reject);
		});
	}
}
