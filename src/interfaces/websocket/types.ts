import type { WebSocket } from 'ws';
import type { WorkSessionAuth } from 'src/domain/entities';

export interface AuthenticatedWebSocket extends WebSocket {
	workSessionAuth: WorkSessionAuth;
	uuid: string;
}

export type WebSocketEventType = 'CONNECT' | 'SEND_MESSAGE';

export interface IncomingMessageDTO {
	type: WebSocketEventType;
	messageTemplate?: string; // Solo requerido en send_message
}

export type OutgoingClientMessage =
	| { type: 'qr'; qr: string }
	| { type: 'connected'; cellPhoneNumber: string }
	| { type: 'progress'; current: number; total: number | string }
	| { type: 'session_closed' }
	| { type: 'error'; message: string };

export function parseMessage(data: WebSocket.RawData): IncomingMessageDTO {
	try {
		let raw: string;

		if (typeof data === 'string') {
			raw = data;
		} else if (Buffer.isBuffer(data)) {
			raw = data.toString('utf8');
		} else {
			throw new Error(`[ws] RawData no soportado: ${typeof data}`);
		}

		const parsed = JSON.parse(raw) as Record<string, unknown>;

		if (!parsed.type || typeof parsed.type !== 'string') {
			throw new Error('[ws] Campo "type" faltante o inválido');
		}

		const messageTemplate =
			parsed.messageTemplate && typeof parsed.messageTemplate === 'string'
				? parsed.messageTemplate
				: undefined;

		return {
			type: parsed.type as WebSocketEventType,
			messageTemplate: messageTemplate,
		};
	} catch {
		throw new Error(`[ws] Error parse message: ${typeof data}`);
	}
}
