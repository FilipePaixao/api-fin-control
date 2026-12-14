import { signedInApi } from '../helpers/api.helper';

describe('Credit cards', () => {
  it('Should create, list by name, change and delete cards', async () => {
    const api = await signedInApi();
    const second = await api.post('/credit-cards', { name: 'Zeta' });
    const first = await api.post('/credit-cards', {
      name: 'Alfa',
      lastFourDigits: '0001',
    });
    expect([first.statusCode, second.statusCode]).toEqual([201, 201]);

    const list = await api.get('/credit-cards').expect(200);
    expect(list.body.map((card: { name: string }) => card.name)).toEqual([
      'Alfa',
      'Zeta',
    ]);

    const url = `/credit-cards/${first.body.id}`;
    const renamed = await api.put(url, { name: 'Beta' }).expect(200);
    expect(renamed.body).toMatchObject({
      name: 'Beta',
      lastFourDigits: '0001',
    });

    const cleared = await api.put(url, { lastFourDigits: null });
    expect(cleared.statusCode).toBe(200);
    expect(cleared.body.lastFourDigits).toBeUndefined();

    await api.delete(url).expect(204);
    await api.get(url).expect(404);
  });

  it('Should refuse invalid digits', async () => {
    const api = await signedInApi();

    await api
      .post('/credit-cards', { name: 'Alfa', lastFourDigits: '12' })
      .expect(400);
  });

  it('Should hide the cards of other users', async () => {
    const owner = await signedInApi();
    const intruder = await signedInApi();
    const { body } = await owner.post('/credit-cards', { name: 'Alfa' });

    await intruder.get(`/credit-cards/${body.id}`).expect(404);
    await intruder.put(`/credit-cards/${body.id}`, { name: 'X' }).expect(404);
    await intruder.delete(`/credit-cards/${body.id}`).expect(404);
  });

  it('Should keep a card that still has expenses', async () => {
    const api = await signedInApi();
    const card = await api.post('/credit-cards', { name: 'Alfa' });
    await api
      .post('/expenses', {
        name: 'Livro',
        amount: 30,
        category: 'EDUCATION',
        referenceMonth: '2026-06',
        creditCardId: card.body.id,
      })
      .expect(201);

    const { body } = await api
      .delete(`/credit-cards/${card.body.id}`)
      .expect(400);

    expect(body).toMatchObject({
      code: 'CREDIT_CARD_IN_USE',
      contextInfo: { expenseCount: 1 },
    });
  });
});
