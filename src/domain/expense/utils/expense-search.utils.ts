import { IExpense } from '../entity/interfaces/expense.interface';
import { getExpenseCategoryLabel } from './expense-labels.utils';
import { buildExpenseSearchTerms } from './expense-search-terms.utils';

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Accent-insensitive text search. Every word of the query has to appear in the
 * expense; matches on the name come before matches on the other fields.
 */
export function searchExpenses(
  expenses: IExpense[],
  query?: string,
): IExpense[] {
  const words = normalize(query ?? '')
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) {
    return expenses;
  }

  const byName: IExpense[] = [];
  const byContext: IExpense[] = [];
  for (const expense of expenses) {
    const name = normalize(expense.name);
    const context = normalize(
      [
        expense.name,
        expense.description,
        getExpenseCategoryLabel(expense.category),
        buildExpenseSearchTerms(expense),
      ].join(' '),
    );
    if (words.every((word) => name.includes(word))) {
      byName.push(expense);
    } else if (words.every((word) => context.includes(word))) {
      byContext.push(expense);
    }
  }
  return [...byName, ...byContext];
}
