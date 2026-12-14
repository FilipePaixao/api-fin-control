import { EExpenseCategory } from '../../../../domain/expense/entity/enums/EExpenseCategory';
import { ExpenseServiceEntity } from '../../../../domain/expense/entity/expense.entity';
import { searchExpenses } from '../../../../domain/expense/utils/expense-search.utils';

const expense = (
  name: string,
  category: EExpenseCategory,
  description?: string,
) =>
  new ExpenseServiceEntity({
    userId: 'user-1',
    name,
    category,
    description,
    amount: 10,
    referenceMonth: '2026-01',
  });

describe('searchExpenses', () => {
  const pharmacy = expense('Farmácia', EExpenseCategory.HEALTH);
  const gift = expense('Presente', EExpenseCategory.OTHER, 'Loja da farmacia');
  const rent = expense('Aluguel', EExpenseCategory.HOUSING);
  const all = [gift, rent, pharmacy];

  it('Should ignore case and accents and put name matches first', () => {
    expect(searchExpenses(all, 'FARMACIA')).toEqual([pharmacy, gift]);
  });

  it('Should need every word of the query', () => {
    expect(searchExpenses(all, 'presente loja')).toEqual([gift]);
    expect(searchExpenses(all, 'presente aluguel')).toEqual([]);
  });

  it('Should return everything for a blank query', () => {
    expect(searchExpenses(all, '  ')).toEqual(all);
    expect(searchExpenses(all)).toEqual(all);
  });
});
