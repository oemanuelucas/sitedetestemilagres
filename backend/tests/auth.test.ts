import request from 'supertest';
import app from '../src/app';
import { seed } from '../prisma/seed';

describe('Autenticação', () => {
  beforeAll(async () => {
    // Executa o seed para popular a base com dados conhecidos
    await seed();
  });

  it('deve fazer login com credenciais válidas e receber um token', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@loja.com', senha: 'admin123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.usuario).toHaveProperty('nome');
  });

  it('não deve fazer login com senha incorreta', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@loja.com', senha: 'senhaerrada' });
    expect(res.status).toBe(401);
  });
});