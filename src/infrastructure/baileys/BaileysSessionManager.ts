import type { Boom } from '@hapi/boom';
import type { Logger } from 'src/application/ports/output';
import type { WorkSessionAuth } from 'src/domain/entities';
import type { ConnectionStateSession, WhatsAppQr } from './types/Events';
import type { WhatsAppSessionsPort } from 'src/domain/ports/output';
import type { WhatsAppSessionEventHandlerPort } from 'src/domain/ports/input';
import { WhatsAppWSClient } from './WhatsAppWSClient';
import { DisconnectReason } from './types';

export class BaileysSessionManager implements WhatsAppSessionsPort {
	private eventHandlerSession!: WhatsAppSessionEventHandlerPort;
	private sessions = new Map<string, WhatsAppWSClient>(); // por cliente

	constructor(private logger: Logger) {}

	setEventHandlerSession(handler: WhatsAppSessionEventHandlerPort) {
		this.eventHandlerSession = handler;
	}

	async connect(wsAuth: WorkSessionAuth, number = 1): Promise<void> {
		if (this.sessions.has(wsAuth.Token)) return;

		const wsClient = new WhatsAppWSClient(this.logger, wsAuth, number);
		await wsClient.init();

		wsClient.socket.ev.on('connection.update', update => {
			void this.handleConnectionUpdate(update);
		});

		wsClient.socket.ev.on('print.qr', this.handleWhatsAppQR.bind(this));

		this.sessions.set(wsAuth.Token, wsClient);
	}

	async sendMessage(
		wsAuth: WorkSessionAuth,
		payload: {
			message: string;
			numero: string;
			withImage: boolean;
			image: Buffer<ArrayBufferLike> | null;
		}
	): Promise<void> {
		const ws = this.sessions.get(wsAuth.Token);
		if (!ws || !ws.socket.isOpen()) {
			throw new Error(`WS not connected for client ${wsAuth.Token}`);
		}
		await ws.handleSendMessage(payload);
	}

	async logout(wsAuth: WorkSessionAuth): Promise<void> {
		const whatsAppWS = this.sessions.get(wsAuth.Token);
		if (whatsAppWS) await whatsAppWS.logout();
		this.sessions.delete(wsAuth.Token);
	}

	async disconnect(wsAuth: WorkSessionAuth): Promise<void> {
		const whatsAppWS = this.sessions.get(wsAuth.Token);
		if (whatsAppWS) await whatsAppWS.close();
		this.sessions.delete(wsAuth.Token);
	}

	async disconnectAll(): Promise<void> {
		for (const [id, whatsAppWS] of this.sessions.entries()) {
			try {
				await whatsAppWS.close();
				this.sessions.delete(id);
			} catch (e) {
				this.logger.error(`Error al cerrar sesión ${id}:`, e);
			}
		}
	}

	async handleConnectionUpdate({ session, update }: ConnectionStateSession) {
		const { connection, lastDisconnect } = update;
		if (connection === 'close') {
			// reconnect if not logged out
			if (
				(lastDisconnect?.error as Boom)?.output?.statusCode ===
				Number(DisconnectReason.restartRequired)
			) {
				if (this.sessions.get(session.Token)) this.sessions.delete(session.Token);
				await this.connect(session, 2);
			} else {
				this.logger.info('Connection closed. You are logged out.');
			}
		}

		if (connection === 'open') {
			if (update.legacy?.user) {
				const parteAntesDeArroba = update.legacy.user.id.split('@')[0];
				const numero = parteAntesDeArroba.split(':')[0];

				if (!session.WhatsAppNumbers.includes(numero)) {
					const ws = this.sessions.get(session.Token);
					if (ws && ws.socket.isOpen()) await ws.logout();

					this.eventHandlerSession.onError(session.Token, 'Número no permitido para conectarse');
					return;
				}

				this.eventHandlerSession.onConnected(session.Token, numero);
			}
		}
	}

	handleWhatsAppQR({ session, qr }: WhatsAppQr) {
		this.eventHandlerSession.onQrGenerated(session.Token, qr);
	}
}
