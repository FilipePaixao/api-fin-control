import { EExpenseCategory } from '../entity/enums/EExpenseCategory';

export const EXPENSE_CATEGORY_LABELS: Record<EExpenseCategory, string> = {
  [EExpenseCategory.HOUSING]: 'Moradia',
  [EExpenseCategory.FOOD]: 'Alimentação',
  [EExpenseCategory.TRANSPORT]: 'Transporte',
  [EExpenseCategory.HEALTH]: 'Saúde',
  [EExpenseCategory.EDUCATION]: 'Educação',
  [EExpenseCategory.ENTERTAINMENT]: 'Lazer',
  [EExpenseCategory.SUBSCRIPTIONS]: 'Assinaturas',
  [EExpenseCategory.DEBT]: 'Dívidas',
  [EExpenseCategory.INVESTMENT]: 'Investimentos',
  [EExpenseCategory.OTHER]: 'Outros',
};

export function getExpenseCategoryLabel(category: EExpenseCategory): string {
  return EXPENSE_CATEGORY_LABELS[category];
}
