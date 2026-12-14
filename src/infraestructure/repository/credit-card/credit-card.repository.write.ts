import { ICreditCard } from '../../../domain/credit-card/entity/interfaces/credit-card.interface';
import { ICreditCardRepositoryWrite } from '../../../domain/credit-card/repository/credit-card.repository.write';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';

export class CreditCardRepositoryWrite implements ICreditCardRepositoryWrite {
  constructor(private readonly cards = localDatabase.creditCards) {}

  create(card: ICreditCard): Promise<ICreditCard> {
    return guardPersistence('creditCards.create', () =>
      this.cards.insert(card),
    );
  }

  updateById(
    id: string,
    payload: Partial<ICreditCard>,
  ): Promise<ICreditCard | null> {
    const clearsDigits = 'lastFourDigits' in payload && !payload.lastFourDigits;
    return guardPersistence('creditCards.update', () =>
      this.cards.update(id, payload, clearsDigits ? ['lastFourDigits'] : []),
    );
  }

  deleteById(id: string): Promise<ICreditCard | null> {
    return guardPersistence(
      'creditCards.delete',
      () => this.cards.remove({ id })[0] ?? null,
    );
  }
}
