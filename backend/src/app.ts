import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth';
import salesRoutes from './routes/sales';
import paymentRoutes from './routes/payment';
import reportRoutes from './routes/reports';
import userRoutes from './routes/users';
import { autenticar, AuthenticatedRequest } from './utils/jwt';

// Carrega variáveis de ambiente do .env raiz
dotenv.config({ path: require('path').resolve(__dirname, '..', '.env') });

const prisma = new PrismaClient();

const app = express();

app.use(cors({ origin: '*', credentials: false }));
app.use(express.json());

// Middleware para anexar lojaId ao request após autenticação
async function anexarLojaId(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  if (req.usuario) {
    const usuariosLojas = await prisma.usuariosLojas.findFirst({ where: { usuarioId: req.usuario.id } });
    (req as any).usuarioLojaId = usuariosLojas?.lojaId;
  }
  next();
}

// Rotas públicas
app.use('/auth', authRoutes);

// Protege as rotas seguintes
app.use(autenticar, anexarLojaId);
app.use('/vendas', salesRoutes);
app.use('/formas-pagamento', paymentRoutes);
app.use('/relatorios', reportRoutes);
app.use('/usuarios', userRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Tratamento de erros padrão
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err);
  if (err instanceof SyntaxError) {
    return res.status(400).json({ message: 'JSON inválido' });
  }
  if (err.message && err.message.includes('arquivo')) {
    return res.status(400).json({ message: err.message });
  }
  return res.status(500).json({ message: 'Erro interno do servidor' });
});

export default app;