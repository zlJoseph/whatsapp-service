import type {
	CachePort,
	ClientNotifierPort,
	FileStoragePort,
	WhatsAppSessionsPort,
} from 'src/domain/ports/output';
import type { Logger } from 'src/application/ports/output';
import type { WorkSessionAuth } from 'src/domain/entities';
import type { CsvMessageBuilder, ImageAttachmentService } from 'src/application/services';

export class SendMessagesWorkflowUseCase {
	private sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

	constructor(
		private readonly whatsapp: WhatsAppSessionsPort,
		private readonly notifier: ClientNotifierPort,
		private readonly storage: FileStoragePort,
		private readonly cache: CachePort,
		private readonly csvBuilder: CsvMessageBuilder,
		private readonly imageService: ImageAttachmentService,
		private readonly logger: Logger
	) {}

	async execute(uuid: string, wsAuth: WorkSessionAuth, messageTemplate: string) {
		this.logger.info('Enviando mensajes masivos', { uuid, wsAuth, messageTemplate });
		this.notifier.notifyProgress(wsAuth.Token, 0, '-');

		const withImage = !!wsAuth.UploadedZipUrl;
		let imageMap: Map<string, Buffer<ArrayBufferLike>> = new Map<string, Buffer>();
		if (withImage) {
			const zipBuffer = await this.storage.getBuffer(wsAuth.UploadedZipUrl);
			imageMap = await this.imageService.extractImages(zipBuffer);
		}

		const streamCSV = await this.storage.getStream(wsAuth.UploadedCSVUrl);
		const messages = await this.csvBuilder.buildMessages(streamCSV, messageTemplate);
		const totalMessages = messages.length;
		this.notifier.notifyProgress(wsAuth.Token, 0, totalMessages);

		// Enviar mensajes
		let current = 0;
		for (const msg of messages) {
			const filename = msg.numero + '.jpg';
			if (imageMap.has(filename)) {
				msg.image = imageMap.get(filename)!;
				msg.withImage = true;
			} else if (imageMap.has('all.jpg')) {
				msg.image = imageMap.get('all.jpg')!;
				msg.withImage = true;
			}

			await this.whatsapp.sendMessage(wsAuth, msg);
			current++;

			this.notifier.notifyProgress(wsAuth.Token, current, totalMessages);
			await this.sleep(100);
		}

		await this.cache.del('ws-token-lookup:' + wsAuth.Token);
		await this.cache.del('wslogin:' + uuid);
		await this.whatsapp.logout(wsAuth);
	}
}
