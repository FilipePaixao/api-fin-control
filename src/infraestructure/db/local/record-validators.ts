import { IRefreshToken } from '../../../domain/auth/entity/interfaces/refresh-token.interface';
import { ICreditCard } from '../../../domain/credit-card/entity/interfaces/credit-card.interface';
import { EExpenseCategory } from '../../../domain/expense/entity/enums/EExpenseCategory';
import { EExpenseStatus } from '../../../domain/expense/entity/enums/EExpenseStatus';
import { EPaymentMethod } from '../../../domain/expense/entity/enums/EPaymentMethod';
import { IExpense } from '../../../domain/expense/entity/interfaces/expense.interface';
import { EIncomeCategory } from '../../../domain/income/entity/enums/EIncomeCategory';
import { EIncomeStatus } from '../../../domain/income/entity/enums/EIncomeStatus';
import { IIncome } from '../../../domain/income/entity/interfaces/income.interface';
import { IUser } from '../../../domain/user/entity/interfaces/user.interface';
import { validateProfileForVerificationStatus } from '../../../domain/user/utils/user-verification-state.utils';

/** Last line of defence before data reaches the disk. */
function requireText<T extends object>(
  record: T,
  fields: Array<keyof T>,
): void {
  for (const field of fields) {
    const value = record[field];
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`${String(field)} is required`);
    }
  }
}

function requireAmount(field: string, value: unknown, minimum = 0): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum) {
    throw new Error(`${field} must be a number of at least ${minimum}`);
  }
}

function requireOption(field: string, value: unknown, options: object): void {
  if (!Object.values(options).includes(value)) {
    throw new Error(`${field} has an unknown value`);
  }
}

export function validateUserRecord(user: IUser): void {
  requireText(user, ['id', 'name', 'email']);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
    throw new Error('email is malformed');
  }
  if (user.age !== undefined && (user.age < 0 || user.age > 150)) {
    throw new Error('age is out of range');
  }
  if (user.profile) {
    validateProfileForVerificationStatus(user.profile);
  }
}

export function validateExpenseRecord(expense: IExpense): void {
  requireText(expense, ['id', 'userId', 'name', 'referenceMonth']);
  requireAmount('amount', expense.amount);
  requireOption('category', expense.category, EExpenseCategory);
  requireOption('status', expense.status, EExpenseStatus);
  if (expense.paymentMethod !== undefined) {
    requireOption('paymentMethod', expense.paymentMethod, EPaymentMethod);
  }
  if (expense.installmentNumber !== undefined) {
    requireAmount('installmentNumber', expense.installmentNumber, 1);
  }
  if (expense.totalInstallments !== undefined) {
    requireAmount('totalInstallments', expense.totalInstallments, 2);
  }
  if (expense.totalAmount !== undefined) {
    requireAmount('totalAmount', expense.totalAmount);
  }
}

export function validateIncomeRecord(income: IIncome): void {
  requireText(income, ['id', 'userId', 'name', 'referenceMonth']);
  requireAmount('amount', income.amount);
  requireOption('category', income.category, EIncomeCategory);
  requireOption('status', income.status, EIncomeStatus);
}

export function validateCreditCardRecord(card: ICreditCard): void {
  requireText(card, ['id', 'userId', 'name']);
}

export function validateRefreshTokenRecord(token: IRefreshToken): void {
  requireText(token, ['id', 'userId', 'tokenHash']);
}
