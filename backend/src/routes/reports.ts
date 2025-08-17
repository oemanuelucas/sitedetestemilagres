import { Router } from 'express';
import { getDailyReport, getMonthlyReport, generateDailyReport, generateMonthlyReport, exportReport } from '../controllers/reportController';
import { autenticar, autorizar } from '../utils/jwt';
import { PapelUsuario } from '@prisma/client';

const router = Router();

// Relatórios diários e mensais (somente usuários autenticados; vendedores veem apenas seus números no dashboard, mas o relatório consolidado é restrito a gerente/financeiro)
router.get('/diario', autenticar, autorizar([PapelUsuario.GERENTE, PapelUsuario.FINANCEIRO, PapelUsuario.VENDEDOR]), getDailyReport);
router.get('/mensal', autenticar, autorizar([PapelUsuario.GERENTE, PapelUsuario.FINANCEIRO, PapelUsuario.VENDEDOR]), getMonthlyReport);

// Geração e envio (somente gerente ou financeiro)
router.post('/diario/gerar', autenticar, autorizar([PapelUsuario.GERENTE, PapelUsuario.FINANCEIRO]), generateDailyReport);
router.post('/mensal/gerar', autenticar, autorizar([PapelUsuario.GERENTE, PapelUsuario.FINANCEIRO]), generateMonthlyReport);

// Exportação de relatórios: tipo (diario ou mensal) é passado via query; formato via rota
router.get('/export/:formato/:tipo', autenticar, autorizar([PapelUsuario.GERENTE, PapelUsuario.FINANCEIRO, PapelUsuario.VENDEDOR]), exportReport);

export default router;