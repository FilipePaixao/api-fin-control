import { REGIONAL_CACHE_TTL_HOURS } from '../env-constants/env.constants';
import { RegionalEconomicsService } from '../../domain/regional-economics/service/regional-economics.service';
import { RegionalFixtureProvider } from '../../infraestructure/data/providers/regional-fixture.provider';

export class RegionalEconomicsServiceFactory {
  static create(): RegionalEconomicsService {
    const fixtures = new RegionalFixtureProvider();
    return new RegionalEconomicsService({
      regionalCostDataProvider: fixtures,
      zipCodeProvider: fixtures,
      zipCodeRentProvider: fixtures,
      cacheTtlMs: REGIONAL_CACHE_TTL_HOURS * 60 * 60 * 1000,
    });
  }
}
