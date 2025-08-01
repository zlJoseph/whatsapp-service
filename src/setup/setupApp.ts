import type { AuthenticatedWebSocket } from 'src/interfaces/websocket';
import type { Logger } from 'src/application/ports/output';
import { WebSocketServer } from 'ws';
import { CacheLocalRepository } from 'src/infrastructure/repositories';
import { BaileysSessionManager } from 'src/infrastructure/baileys';
import { WebSocketHandler } from 'src/interfaces/websocket';
import {
	CsvMessageBuilder,
	ImageAttachmentService,
	NotifierService,
} from 'src/application/services';
import {
	ConnectToWhatsAppSessionUseCase,
	SendMessagesWorkflowUseCase,
	WorkSessionAuthUseCase,
} from 'src/application/useCases';
import { validateWebSocketConnection } from 'src/interfaces/middleware';
import { registerShutdownDependencies } from 'src/setup/shutdownHandler';
import { LocalStorage } from 'src/infrastructure/storage';

let wss: WebSocketServer;

// eslint-disable-next-line @typescript-eslint/require-await
export async function setupApp(logger: Logger) {
	//const redisClient = await initRedisClient(logger);
	//const cache = new CacheRedisRepository(redisClient);
	//const storage = new S3Storage('whatbot-prd');

	const cache = new CacheLocalRepository();
	const storage = new LocalStorage();

	const whatsapp = new BaileysSessionManager(logger);
	const wsHandler = new WebSocketHandler(logger);
	const notifier = new NotifierService(wsHandler);

	const connectToWhatsAppUseCase = new ConnectToWhatsAppSessionUseCase(whatsapp, notifier);
	const sendMessagesWorkflowUseCase = new SendMessagesWorkflowUseCase(
		whatsapp,
		notifier,
		storage,
		cache,
		new CsvMessageBuilder(),
		new ImageAttachmentService(),
		logger
	);

	wsHandler.setHandlers({
		connect: connectToWhatsAppUseCase,
		sendMessage: sendMessagesWorkflowUseCase,
	}); // comunica flujo con socket handler
	whatsapp.setEventHandlerSession(connectToWhatsAppUseCase);

	// Crear WebSocket server
	const PORT = parseInt(process.env.PORT ?? '8081', 10);
	const workSessionAuthUseCase = new WorkSessionAuthUseCase(cache);
	wss = new WebSocketServer({ port: PORT });

	wss.on('connection', (wsRaw, request) => {
		void (async () => {
			const ws = wsRaw as AuthenticatedWebSocket;
			const isValid = await validateWebSocketConnection(ws, request, workSessionAuthUseCase);

			if (!isValid) {
				ws.close(1008, 'Token inválido');
				return;
			}
			wsHandler.handleConnection(ws);
		})();
	});

	wss.on('listening', () => {
		logger.info(`[whatsapp-service] WebSocket server listening on port ${PORT}`);
	});

	registerShutdownDependencies({
		//redis: redisClient,
		webSocketServer: wss,
		wsHandler,
		whatsappManager: whatsapp,
		logger,
	});
}
