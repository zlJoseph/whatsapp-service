import type { Logger } from 'src/application/ports/output';
import type { WorkSessionAuth } from 'src/domain/entities';
import type { OutgoingClientMessage, AuthenticatedWebSocket } from 'src/interfaces/websocket';
import { parseMessage } from 'src/interfaces/websocket';
import type WebSocket from 'ws';

type SupportedHandlers = {
	connect: {
		execute(wsAuth: WorkSessionAuth): Promise<void>;
		disconnect(wsAuth: WorkSessionAuth): Promise<void>;
	};
	sendMessage: { execute(uuid: string, wsAuth: WorkSessionAuth, message: string): Promise<void> };
};

export class WebSocketHandler {
	private handlers!: SupportedHandlers;
	private clients: Map<string, AuthenticatedWebSocket> = new Map();

	constructor(private logger: Logger) {}

	setHandlers(handlers: SupportedHandlers) {
		this.handlers = handlers;
	}

	// Conexión ya validada
	handleConnection(ws: AuthenticatedWebSocket) {
		if (this.clients.has(ws.workSessionAuth.Token)) return;

		this.clients.set(ws.workSessionAuth.Token, ws);

		ws.on('message', (data: WebSocket.RawData) => {
			void (async () => {
				try {
					const dto = parseMessage(data);
					this.logger.info('Entrando DTO', dto);

					if (dto.type === 'CONNECT') {
						await this.handlers.connect.execute(ws.workSessionAuth);
					}

					if (dto.type === 'SEND_MESSAGE') {
						await this.handlers.sendMessage.execute(
							ws.uuid,
							ws.workSessionAuth,
							dto.messageTemplate!
						);
					}
					// Deslogearse
				} catch (err) {
					this.sendToClient(ws.workSessionAuth.Token, {
						type: 'error',
						message: 'Error al procesar el mensaje',
					});
					this.logger.error('[ws-server] Error procesando evento:', err);
				}
			})();
		});

		ws.on('close', () => {
			void (async () => {
				for (const [session, socket] of this.clients.entries()) {
					if (socket === ws) {
						await this.handlers.connect.disconnect(socket.workSessionAuth);
						this.clients.delete(session);
						break;
					}
				}
			})();
		});

		ws.send(JSON.stringify({ type: 'ready' }));
	}

	closeAllClients() {
		for (const ws of this.clients.values()) {
			if (ws.readyState === ws.OPEN) {
				ws.close(1001, 'Servidor apagado');
			}
		}
		this.clients.clear();
	}

	sendToClient<T extends OutgoingClientMessage>(token: string, message: T): void {
		const ws = this.clients.get(token);
		if (ws && ws.readyState === ws.OPEN) {
			ws.send(JSON.stringify(message));
		}
	}
}
