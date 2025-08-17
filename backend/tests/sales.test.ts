import request from 'supertest';
import app from '../src/app';
import { seed } from '../prisma/seed';

describe('Vendas', () => {
  let token: string;
  let formaPagamentoId: string;
  beforeAll(async () => {
    await seed();
    // login como vendedor1
    const res = await request(app).post('/auth/login').send({ email: 'vendedor1@loja.com', senha: 'vendedor123' });
    token = res.body.token;
    // obtém o id da primeira forma de pagamento
    const admin = await request(app).post('/auth/login').send({ email: 'admin@loja.com', senha: 'admin123' });
    const formasRes = await request(app)
      .get('/formas-pagamento')
      .set('Authorization', `Bearer ${admin.body.token}`);
    formaPagamentoId = formasRes.body[0].id;
  });
  it('deve criar uma nova venda e calcular valor líquido', async () => {
    const res = await request(app)
      .post('/vendas')
      .set('Authorization', `Bearer ${token}`)
      .field('nome', 'Teste de Venda')
      .field('valorBruto', '100')
      .field('desconto', '10')
      .field('formaPagamentoId', formaPagamentoId)
      .field('status', 'PAGO');
    expect(res.status).toBe(201);
    expect(res.body.valorLiquido).toBe(90);
  });
});

async function getFirstPaymentId(): Promise<string> {
  // como estamos em contexto de teste, chama a API para pegar formas de pagamento
  const loginRes = await request(app).post('/auth/login').send({ email: 'admin@loja.com', senha: 'admin123' });
  const adminToken = loginRes.body.token;
  const formasRes = await request(app).get('/formas-pagamento').set('Authorization', `Bearer ${adminToken}`);
  return formasRes.body[0].id;
}