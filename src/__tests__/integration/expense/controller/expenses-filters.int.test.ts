import { signedInApi } from '../../helpers/api.helper';

const names = (body: Array<{ name: string }>) => body.map(({ name }) => name);

describe('Expense filters', () => {
  it('Should filter by text, period and resolved status', async () => {
    const api = await signedInApi();
    const add = (name: string, category: string, dueDate?: string) =>
      api
        .post('/expenses', {
          name,
          category,
          dueDate,
          amount: 50,
          referenceMonth: '2020-01',
        })
        .expect(201);
    await add('Farmácia Exemplo', 'HEALTH', '2020-01-10T12:00:00.000Z');
    await add('Aluguel', 'HOUSING', '2020-01-20T12:00:00.000Z');
    await add('Sem vencimento', 'OTHER');
    const list = async (query: Record<string, string> = {}) =>
      names(
        (await api.get(`/expenses?${new URLSearchParams(query)}`).expect(200))
          .body,
      );

    expect(await list()).toEqual([
      'Aluguel',
      'Farmácia Exemplo',
      'Sem vencimento',
    ]);
    expect(await list({ search: 'farmacia' })).toEqual(['Farmácia Exemplo']);
    expect(
      await list({
        from: '2020-01-15T00:00:00.000Z',
        to: '2020-01-31T00:00:00.000Z',
      }),
    ).toEqual(['Aluguel']);
    expect(await list({ status: 'OVERDUE' })).toEqual([
      'Aluguel',
      'Farmácia Exemplo',
    ]);
    expect(await list({ status: 'PENDING' })).toEqual(['Sem vencimento']);
  });

  it('Should split the amount and delete the whole installment group', async () => {
    const api = await signedInApi();
    const { body } = await api
      .post('/expenses/installments', {
        name: 'Curso',
        totalAmount: 100,
        totalInstallments: 3,
        category: 'EDUCATION',
        referenceMonth: '2026-11',
      })
      .expect(201);

    const cents = body.map((item: { amount: number }) =>
      Math.round(item.amount * 100),
    );
    expect(cents.reduce((sum: number, value: number) => sum + value)).toBe(
      10000,
    );
    expect(body[2].referenceMonth).toBe('2027-01');

    const url = `/expenses/installments/${body[0].installmentGroupId}`;
    await api.delete(url).expect(204);
    await api.delete(url).expect(404);
    expect((await api.get('/expenses')).body).toEqual([]);
  });
});
