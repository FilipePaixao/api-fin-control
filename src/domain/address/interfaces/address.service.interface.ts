import { IAddressLookupResult } from '../../user/entity/interfaces/address.interface';
import { IZipCodeProvider } from './zip-code.provider.interface';

export interface IParamsAddressService {
  zipCodeProvider: IZipCodeProvider;
}

export interface IAddressService {
  lookupZipCode(zipCode: string): Promise<IAddressLookupResult>;
}
