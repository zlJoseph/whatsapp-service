export interface WhatsAppSessionEventHandlerPort {
	onQrGenerated(workSessionToken: string, qr: string): void;
	onConnected(workSessionToken: string, cellPhoneNumber: string): void;
	onSessionClosed(workSessionToken: string): void;
	onError(workSessionToken: string, error: string): void;
}
