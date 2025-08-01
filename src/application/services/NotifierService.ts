import type { ClientNotifierPort } from 'src/domain/ports/output';
import type { WebSocketHandler } from 'src/interfaces/websocket';

export class NotifierService implements ClientNotifierPort {
	constructor(private readonly wsHandler: WebSocketHandler) {}

	notifyQR(token: string, qr: string) {
		this.wsHandler.sendToClient(token, { type: 'qr', qr });
	}

	notifyConnected(token: string, cellPhoneNumber: string): void {
		this.wsHandler.sendToClient(token, { type: 'connected', cellPhoneNumber });
	}

	notifyProgress(token: string, current: number, total: number | string) {
		this.wsHandler.sendToClient(token, { type: 'progress', current, total });
	}

	notifyError(token: string, message: string) {
		this.wsHandler.sendToClient(token, { type: 'error', message });
	}

	notifySessionClosed(token: string): void {
		this.wsHandler.sendToClient(token, { type: 'error', message: 'Conexión cerrada' });
	}
}
