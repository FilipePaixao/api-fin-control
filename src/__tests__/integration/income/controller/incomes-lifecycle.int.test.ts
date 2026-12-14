import { signedInApi } from '../../helpers/api.helper';

const salary = {
  name: 'Salário Exemplo',
  amount: 5000,
  category: 'SALARY',
  referenceMonth: '2026-06',
};

describe('Incomes', () => {
  it('Should change, receive and delete an income', async () => {
    const api = await signedInApi();
    const { body } = await api.post('/incomes', salary).expect(201);
    const url = `/incomes/${body.id}`;

    const changed = await api.put(url, { amount: 5500 }).expect(200);
    const received = await api.patch(`${url}/receive`, {}).expect(200);

    expect(changed.body.amount).toBe(5500);
    expect(received.body).toMatchObject({ status: 'RECEIVED', amount: 5500 });
    expect(received.body.receivedAt).toEqual(expect.any(String));
    await api.delete(url).expect(204);
    await api.get(url).expect(404);
  });

  it('Should list the newest months first and apply filters', async () => {
    const api = await signedInApi();
    await api.post('/incomes', { ...salary, referenceMonth: '2026-05' });
    await api.post('/incomes', salary);

    const all = await api.get('/incomes').expect(200);
    const may = await api.get('/incomes?referenceMonth=2026-05').expect(200);

    expect(
      all.body.map((item: { referenceMonth: string }) => item.referenceMonth),
    ).toEqual(['2026-06', '2026-05']);
    expect(may.body).toHaveLength(1);
  });

  it('Should hide the incomes of other users', async () => {
    const owner = await signedInApi();
    const intruder = await signedInApi();
    const { body } = await owner.post('/incomes', salary);

    await intruder.get(`/incomes/${body.id}`).expect(404);
    await intruder.patch(`/incomes/${body.id}/receive`, {}).expect(404);
    expect((await intruder.get('/incomes')).body).toEqual([]);
  });
});
