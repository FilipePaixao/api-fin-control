import { IAddressLookupResult } from '../../user/entity/interfaces/address.interface';

export interface IZipCodeProvider {
  lookupZipCode(zipCode: string): Promise<IAddressLookupResult | null>;
}
