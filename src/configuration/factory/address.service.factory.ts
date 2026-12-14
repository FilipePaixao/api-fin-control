import { AddressService } from '../../domain/address/service/address.service';
import { RegionalFixtureProvider } from '../../infraestructure/data/providers/regional-fixture.provider';

export class AddressServiceFactory {
  static create(): AddressService {
    return new AddressService({
      zipCodeProvider: new RegionalFixtureProvider(),
    });
  }
}
