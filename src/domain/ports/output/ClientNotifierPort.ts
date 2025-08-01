export interface ClientNotifierPort {
	notifyQR(token: string, qr: string): void;
	notifyConnected(token: string, cellPhoneNumber: string): void;
	notifyProgress(token: string, current: number, total: number | string): void;
	notifySessionClosed(token: string): void;
	notifyError(token: string, message: string): void;
}
