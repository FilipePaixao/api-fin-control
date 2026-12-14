import { ERegionalFallbackLevel } from '../entity/enums/ERegionalFallbackLevel';
import {
  IRegionalCostBreakdown,
  IRegionalRentStats,
} from '../entity/interfaces/regional-cost-profile.interface';

export interface IRegionalCostData {
  city: string;
  state: string;
  rentPerM2: number;
  costOfLivingIndex: number;
  costBreakdown: IRegionalCostBreakdown;
}

/** City, state and national averages. */
export interface IRegionalCostDataProvider {
  getReferencePeriod(): string;
  findByCity(city: string, state: string): IRegionalCostData | null;
  findByState(state: string): IRegionalCostData | null;
  getNationalAverage(): IRegionalCostData;
}

export interface IZipCodeRentResult {
  fallbackLevel: ERegionalFallbackLevel;
  rentPerM2: IRegionalRentStats;
  referencePeriod: string;
}

/** More precise rent data, available for some zip code prefixes only. */
export interface IZipCodeRentProvider {
  lookupByZipCode(zipCode: string): Promise<IZipCodeRentResult | null>;
}
