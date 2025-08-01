import { PinoLogger } from 'src/infrastructure/logger';
import { setupApp } from 'src/setup/setupApp';
import { shutdown } from 'src/setup/shutdownHandler';

const logger = new PinoLogger();

setupApp(logger).catch(err => {
	logger.error('Error al inciar el servidor', err);
});

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
process.once('uncaughtException', err => {
	logger.error('Excepción no capturada:', err);
	void shutdown('uncaughtException');
});
