import { ICreditCard } from '../../../domain/credit-card/entity/interfaces/credit-card.interface';
import { ICreditCardRepositoryRead } from '../../../domain/credit-card/repository/credit-card.repository.read';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';

export class CreditCardRepositoryRead implements ICreditCardRepositoryRead {
  constructor(private readonly cards = localDatabase.creditCards) {}

  findById(id: string): Promise<ICreditCard | null> {
    return guardPersistence('creditCards.findById', () =>
      this.cards.findOne({ id }),
    );
  }

  listByUserId(userId: string): Promise<ICreditCard[]> {
    return guardPersistence('creditCards.list', () =>
      this.cards.find({ userId }).sort((a, b) => a.name.localeCompare(b.name)),
    );
  }
}
