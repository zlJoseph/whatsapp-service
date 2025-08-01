import type { ClientNotifierPort, WhatsAppSessionsPort } from 'src/domain/ports/output';
import type { WorkSessionAuth } from 'src/domain/entities';
import type { WhatsAppSessionEventHandlerPort } from 'src/domain/ports/input';

export class ConnectToWhatsAppSessionUseCase implements WhatsAppSessionEventHandlerPort {
	constructor(
		private readonly whatsapp: WhatsAppSessionsPort,
		private readonly notifier: ClientNotifierPort
	) {}

	async execute(wsAuth: WorkSessionAuth): Promise<void> {
		await this.whatsapp.connect(wsAuth);
	}

	async disconnect(wsAuth: WorkSessionAuth) {
		await this.whatsapp.disconnect(wsAuth);
	}

	onQrGenerated(workSessionToken: string, qr: string): void {
		this.notifier.notifyQR(workSessionToken, qr);
	}

	onConnected(workSessionToken: string, cellPhoneNumber: string): void {
		this.notifier.notifyConnected(workSessionToken, cellPhoneNumber);
	}

	onSessionClosed(workSessionToken: string): void {
		this.notifier.notifySessionClosed(workSessionToken);
	}

	onError(workSessionToken: string, error: string): void {
		this.notifier.notifyError(workSessionToken, error);
	}
}
