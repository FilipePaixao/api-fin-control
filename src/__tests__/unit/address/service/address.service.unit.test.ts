import { EErrorCode } from '../../../../domain/common/errors/enums/EErrorCode';
import { AddressService } from '../../../../domain/address/service/address.service';
import { IZipCodeProvider } from '../../../../domain/address/interfaces/zip-code.provider.interface';

function createZipCodeProviderMock(
  override: Partial<IZipCodeProvider> = {},
): IZipCodeProvider {
  return {
    lookupZipCode: jest.fn(),
    ...override,
  };
}

describe('When looking up an invalid zip code in AddressService', () => {
  it('Should reject with ADDRESS_INVALID_ZIP_CODE', async () => {
    const service = new AddressService({
      zipCodeProvider: createZipCodeProviderMock(),
    });

    await expect(service.lookupZipCode('123')).rejects.toMatchObject({
      status: 400,
      errorCode: EErrorCode.ADDRESS_INVALID_ZIP_CODE,
    });
  });
});

describe('When the provider does not find a zip code in AddressService', () => {
  it('Should reject with RESOURCE_NOT_FOUND', async () => {
    const service = new AddressService({
      zipCodeProvider: createZipCodeProviderMock({
        lookupZipCode: jest.fn().mockResolvedValue(null),
      }),
    });

    await expect(service.lookupZipCode('00000000')).rejects.toMatchObject({
      status: 404,
      errorCode: EErrorCode.RESOURCE_NOT_FOUND,
    });
  });
});

describe('When the provider returns a valid address in AddressService', () => {
  it('Should return normalized lookup result', async () => {
    const service = new AddressService({
      zipCodeProvider: createZipCodeProviderMock({
        lookupZipCode: jest.fn().mockResolvedValue({
          zipCode: '00110000',
          street: 'Avenida das Marés',
          neighborhood: 'Cais Novo',
          city: 'Porto Aurora',
          state: 'AX',
        }),
      }),
    });

    const result = await service.lookupZipCode('00110-000');

    expect(result).toEqual({
      zipCode: '00110000',
      street: 'Avenida das Marés',
      neighborhood: 'Cais Novo',
      city: 'Porto Aurora',
      state: 'AX',
    });
  });
});
