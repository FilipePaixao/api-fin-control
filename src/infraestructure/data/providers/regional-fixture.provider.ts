import { IZipCodeProvider } from '../../../domain/address/interfaces/zip-code.provider.interface';
import { ERegionalFallbackLevel } from '../../../domain/regional-economics/entity/enums/ERegionalFallbackLevel';
import {
  IRegionalCostData,
  IRegionalCostDataProvider,
  IZipCodeRentProvider,
  IZipCodeRentResult,
} from '../../../domain/regional-economics/interfaces/regional-data.provider.interface';
import { IAddressLookupResult } from '../../../domain/user/entity/interfaces/address.interface';
import fixture from '../fixtures/regions.json';

interface IZipCodePrefix {
  prefix: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  rent?: {
    average: number;
    median: number;
    support: number;
    fallbackLevel: string;
  };
}

const zipCodePrefixes: IZipCodePrefix[] = fixture.zipCodePrefixes;

const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

/** Serves every regional lookup from the synthetic fixture, without network. */
export class RegionalFixtureProvider
  implements IZipCodeProvider, IRegionalCostDataProvider, IZipCodeRentProvider
{
  async lookupZipCode(zipCode: string): Promise<IAddressLookupResult | null> {
    const digits = zipCode.replace(/\D/g, '');
    const region = this.findPrefix(digits);
    if (!region) {
      return null;
    }
    const { street, neighborhood, city, state } = region;
    return { zipCode: digits, street, neighborhood, city, state };
  }

  async lookupByZipCode(zipCode: string): Promise<IZipCodeRentResult | null> {
    const rent = this.findPrefix(zipCode.replace(/\D/g, ''))?.rent;
    if (!rent) {
      return null;
    }
    const { fallbackLevel, ...rentPerM2 } = rent;
    return {
      fallbackLevel: fallbackLevel as ERegionalFallbackLevel,
      rentPerM2,
      referencePeriod: fixture.referencePeriod,
    };
  }

  getReferencePeriod(): string {
    return fixture.referencePeriod;
  }

  findByCity(city: string, state: string): IRegionalCostData | null {
    return (
      fixture.cities.find(
        (item) =>
          normalize(item.city) === normalize(city) &&
          normalize(item.state) === normalize(state),
      ) ?? null
    );
  }

  findByState(state: string): IRegionalCostData | null {
    return (
      fixture.stateAverages.find(
        (item) => normalize(item.state) === normalize(state),
      ) ?? null
    );
  }

  getNationalAverage(): IRegionalCostData {
    return fixture.nationalAverage;
  }

  private findPrefix(digits: string): IZipCodePrefix | undefined {
    return zipCodePrefixes.find(({ prefix }) => digits.startsWith(prefix));
  }
}
