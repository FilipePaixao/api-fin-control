import { buildPdf } from '../../helpers/pdf.helper';
import { localDatabase } from '../../../../infraestructure/db/local/local-database';
import supertest from 'supertest';
import { app } from '../../helpers/app.helper';
import { EExpenseCategory } from '../../../../domain/expense/entity/enums/EExpenseCategory';
import { EIncomeCategory } from '../../../../domain/income/entity/enums/EIncomeCategory';
import { createAuthenticatedUser } from '../../helpers/auth.helper';

describe('When confirming statement import', () => {
  it('Should create selected expenses and incomes', async () => {
    const { user, token } = await createAuthenticatedUser();

    const response = await supertest(app)
      .post('/api/imports/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({
        documentType: 'STATEMENT',
        transactions: [
          {
            kind: 'EXPENSE',
            name: 'Mercado',
            amount: 80.5,
            date: '2026-09-10',
            referenceMonth: '2026-09',
            category: EExpenseCategory.FOOD,
            paymentMethod: 'DEBIT_CARD',
            selected: true,
          },
          {
            kind: 'INCOME',
            name: 'Freelance',
            amount: 1500,
            date: '2026-09-12',
            referenceMonth: '2026-09',
            category: EIncomeCategory.FREELANCE,
            selected: true,
          },
        ],
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.expenses).toHaveLength(1);
    expect(response.body.incomes).toHaveLength(1);
    expect(response.body.expenses[0]).toMatchObject({
      userId: user.id,
      name: 'Mercado',
      amount: 80.5,
      category: EExpenseCategory.FOOD,
    });
    expect(response.body.incomes[0]).toMatchObject({
      userId: user.id,
      name: 'Freelance',
      amount: 1500,
      category: EIncomeCategory.FREELANCE,
    });

    const persistedExpense = localDatabase.expenses.findOne({
      id: response.body.expenses[0].id,
    });
    const persistedIncome = localDatabase.incomes.findOne({
      id: response.body.incomes[0].id,
    });
    expect(persistedExpense).not.toBeNull();
    expect(persistedIncome).not.toBeNull();
  });
});

describe('When analyzing import without authentication', () => {
  it('Should return 401', async () => {
    const response = await supertest(app)
      .post('/api/imports/analyze')
      .field('documentType', 'INVOICE')
      .attach('file', Buffer.from('%PDF-1.4'), 'invoice.pdf');

    expect(response.statusCode).toBe(401);
  });
});

describe('When analyzing import with invalid PDF', () => {
  it('Should return 400', async () => {
    const { token } = await createAuthenticatedUser();

    const response = await supertest(app)
      .post('/api/imports/analyze')
      .set('Authorization', `Bearer ${token}`)
      .field('documentType', 'INVOICE')
      .attach('file', Buffer.from('not-a-pdf'), 'fake.pdf');

    expect(response.statusCode).toBe(400);
  });
});

describe('When importing a real PDF from end to end', () => {
  it('Should analyze, confirm and then report everything as duplicate', async () => {
    const { token } = await createAuthenticatedUser();
    const authorization = `Bearer ${token}`;
    const card = await supertest(app)
      .post('/api/credit-cards')
      .set('Authorization', authorization)
      .send({ name: 'Cartao Exemplo', lastFourDigits: '0001' })
      .expect(201);
    const analyze = () =>
      supertest(app)
        .post('/api/imports/analyze')
        .set('Authorization', authorization)
        .field('documentType', 'INVOICE')
        .attach(
          'file',
          buildPdf([
            'FATURA 28 SET 2026',
            '21 AGO Mercado Exemplo R$ 19,58',
            '22 AGO Cinema Exemplo R$ 45,00',
          ]),
          'fatura.pdf',
        )
        .expect(200);

    const first = await analyze();
    const confirmed = await supertest(app)
      .post('/api/imports/confirm')
      .set('Authorization', authorization)
      .send({
        documentType: 'INVOICE',
        creditCardId: card.body.id,
        transactions: first.body.transactions,
      })
      .expect(201);
    const second = await analyze();

    expect(first.body.transactions).toHaveLength(2);
    expect(confirmed.body.expenses).toHaveLength(2);
    expect(confirmed.body.expenses[0].creditCardId).toBe(card.body.id);
    expect(
      second.body.transactions.every(
        (item: { duplicate: boolean }) => item.duplicate,
      ),
    ).toBe(true);
  });
});
