import type { WorkSessionAuth } from 'src/domain/entities';

export interface MessagePayload {
	message: string;
	numero: string;
	withImage: boolean;
	image: Buffer | null;
}

export interface WhatsAppSessionsPort {
	connect(session: WorkSessionAuth): Promise<void>;
	sendMessage(session: WorkSessionAuth, payload: MessagePayload): Promise<void>;
	disconnect(session: WorkSessionAuth): Promise<void>;
	disconnectAll(): Promise<void>;
	logout(session: WorkSessionAuth): Promise<void>;
}
