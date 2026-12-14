import { IAddress } from '../../domain/user/entity/interfaces/address.interface';

/** Fictional address, present in the synthetic zip code fixture. */
export const addressMock: IAddress = {
  zipCode: '00110000',
  street: 'Avenida das Marés',
  neighborhood: 'Cais Novo',
  city: 'Porto Aurora',
  state: 'AX',
  number: '100',
};
