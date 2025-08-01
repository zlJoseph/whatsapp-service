import type { Server } from 'ws';
import type { WebSocketHandler } from 'src/interfaces/websocket';
import type { Logger } from 'src/application/ports/output';
import type { createClient } from 'redis';
import type { WhatsAppSessionsPort } from 'src/domain/ports/output';

const redis: ReturnType<typeof createClient> | null = null;
let wsServer: Server | null = null;
let handler: WebSocketHandler | null = null;
let whatsapp: WhatsAppSessionsPort | null = null;
let logger: Logger | null = null;

export function registerShutdownDependencies(deps: {
	//redis: ReturnType<typeof createClient>;
	webSocketServer: Server;
	wsHandler: WebSocketHandler;
	whatsappManager: WhatsAppSessionsPort;
	logger: Logger;
}) {
	//redis = deps.redis;
	wsServer = deps.webSocketServer;
	handler = deps.wsHandler;
	whatsapp = deps.whatsappManager;
	logger = deps.logger;
}

export async function shutdown(signal?: string) {
	logger?.info(`Apagando aplicación... [${signal ?? 'manual'}]`);

	try {
		// 1. Cerrar WebSocket clients
		handler?.closeAllClients();

		// 2. Cerrar sesiones de WhatsApp activas
		await whatsapp?.disconnectAll();

		// 3. Cerrar WebSocket server
		await new Promise(resolve => wsServer?.close(() => resolve(null)));

		// 4. Cerrar Redis
		if (redis?.isOpen) await redis.quit();

		logger?.info('Apagado limpio completado');
		process.exit(0);
	} catch (err) {
		logger?.error('Error durante el shutdown:', err);
		process.exit(1);
	}
}
