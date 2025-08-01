import type { WorkSessionAuth } from 'src/domain/entities';
import type { CachePort } from 'src/domain/ports/output';

export class WorkSessionAuthUseCase {
	constructor(private cacheRepo: CachePort) {}

	async getWorSessionAuth(token: string): Promise<[WorkSessionAuth | null, string | null]> {
		const uuid = await this.cacheRepo.get<string>(`ws-token-lookup:${token}`);
		const wsAuth = await this.cacheRepo.get<WorkSessionAuth>(`ws-login:${uuid}`);

		return [wsAuth, uuid];
	}
}
