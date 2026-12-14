import { ERegionalConfidence } from '../../../../domain/regional-economics/entity/enums/ERegionalConfidence';
import { ERegionalDataSource } from '../../../../domain/regional-economics/entity/enums/ERegionalDataSource';
import { ERegionalFallbackLevel } from '../../../../domain/regional-economics/entity/enums/ERegionalFallbackLevel';
import { RegionalEconomicsService } from '../../../../domain/regional-economics/service/regional-economics.service';
import { ELivingSituation } from '../../../../domain/user/entity/enums/ELivingSituation';
import {
  IRegionalCostDataProvider,
  IZipCodeRentProvider,
} from '../../../../domain/regional-economics/interfaces/regional-data.provider.interface';
import { IZipCodeProvider } from '../../../../domain/address/interfaces/zip-code.provider.interface';

const CITY_DATA = {
  city: 'Porto Aurora',
  state: 'AX',
  rentPerM2: 60,
  costOfLivingIndex: 140,
  costBreakdown: { housing: 1.5, food: 1.18, transport: 1.25 },
};

function createCostDataProviderMock(
  override: Partial<IRegionalCostDataProvider> = {},
): IRegionalCostDataProvider {
  return {
    getReferencePeriod: jest.fn().mockReturnValue('2026-01'),
    findByCity: jest.fn().mockReturnValue(CITY_DATA),
    findByState: jest.fn(),
    getNationalAverage: jest.fn().mockReturnValue({
      city: 'National average',
      state: '--',
      rentPerM2: 40,
      costOfLivingIndex: 100,
      costBreakdown: { housing: 1, food: 1, transport: 1 },
    }),
    ...override,
  };
}

function createZipCodeProviderMock(
  override: Partial<IZipCodeProvider> = {},
): IZipCodeProvider {
  return {
    lookupZipCode: jest.fn(),
    ...override,
  };
}

describe('When resolving regional cost profile', () => {
  it('Should return null when user has no zip code', async () => {
    const service = new RegionalEconomicsService({
      regionalCostDataProvider: createCostDataProviderMock(),
      zipCodeProvider: createZipCodeProviderMock(),
    });

    const result = await service.getRegionalCostProfile({
      id: 'user-1',
      name: 'Test',
      email: 'test@example.com',
      createdAt: new Date(),
      profile: { occupationArea: 'TI' },
    });

    expect(result).toBeNull();
  });

  it('Should build profile from the regional averages when there is no zip code rent', async () => {
    const service = new RegionalEconomicsService({
      regionalCostDataProvider: createCostDataProviderMock(),
      zipCodeProvider: createZipCodeProviderMock(),
    });

    const result = await service.getRegionalCostProfile({
      id: 'user-1',
      name: 'Test',
      email: 'test@example.com',
      createdAt: new Date(),
      profile: {
        livingSituation: ELivingSituation.ALONE,
        address: {
          zipCode: '00110000',
          street: 'Avenida das Marés',
          neighborhood: 'Cais Novo',
          city: 'Porto Aurora',
          state: 'AX',
          number: '100',
        },
      },
    });

    expect(result).toMatchObject({
      zipCode: '00110000',
      city: 'Porto Aurora',
      state: 'AX',
      dataSource: ERegionalDataSource.REGIONAL_AVERAGE,
      rentPerM2: { average: 60 },
      costOfLivingIndex: 140,
      confidence: ERegionalConfidence.MEDIUM,
      fallbackLevel: ERegionalFallbackLevel.CITY,
      housingSituationFactor: 1,
      estimatedRent: {
        studio: 2100,
        oneBedroom: 3000,
        twoBedroom: 4200,
      },
    });
  });

  it('Should apply housing situation factor for users living with parents', async () => {
    const service = new RegionalEconomicsService({
      regionalCostDataProvider: createCostDataProviderMock(),
      zipCodeProvider: createZipCodeProviderMock(),
    });

    const result = await service.getRegionalCostProfile({
      id: 'user-1',
      name: 'Test',
      email: 'test@example.com',
      createdAt: new Date(),
      profile: {
        livingSituation: ELivingSituation.WITH_PARENTS,
        address: {
          zipCode: '00110000',
          street: 'Avenida das Marés',
          neighborhood: 'Cais Novo',
          city: 'Porto Aurora',
          state: 'AX',
          number: '100',
        },
      },
    });

    expect(result?.housingSituationFactor).toBe(0);
    expect(result?.adjustedEstimatedRent.oneBedroom).toBe(0);
  });

  it('Should prefer the zip code rent when there is one', async () => {
    const zipCodeRentProvider: IZipCodeRentProvider = {
      lookupByZipCode: jest.fn().mockResolvedValue({
        fallbackLevel: ERegionalFallbackLevel.NEIGHBORHOOD,
        rentPerM2: { average: 70, median: 68, support: 120 },
        referencePeriod: '2026-01',
      }),
    };

    const service = new RegionalEconomicsService({
      regionalCostDataProvider: createCostDataProviderMock(),
      zipCodeProvider: createZipCodeProviderMock(),
      zipCodeRentProvider,
    });

    const result = await service.getRegionalCostProfile({
      id: 'user-1',
      name: 'Test',
      email: 'test@example.com',
      createdAt: new Date(),
      profile: {
        livingSituation: ELivingSituation.WITH_PARTNER,
        address: {
          zipCode: '00110000',
          street: 'Avenida das Marés',
          neighborhood: 'Cais Novo',
          city: 'Porto Aurora',
          state: 'AX',
          number: '100',
        },
      },
    });

    expect(zipCodeRentProvider.lookupByZipCode).toHaveBeenCalledWith(
      '00110000',
    );
    expect(result).toMatchObject({
      dataSource: ERegionalDataSource.BLENDED,
      rentPerM2: { average: 70, median: 68, support: 120 },
      fallbackLevel: ERegionalFallbackLevel.NEIGHBORHOOD,
      confidence: ERegionalConfidence.MEDIUM,
      housingSituationFactor: 0.5,
      adjustedEstimatedRent: {
        oneBedroom: 1750,
      },
    });
  });
});
