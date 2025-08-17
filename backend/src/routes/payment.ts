import { Router } from 'express';
import { listPaymentMethods, upsertPaymentMethod } from '../controllers/paymentController';
import { autenticar, autorizar } from '../utils/jwt';
import { PapelUsuario } from '@prisma/client';

const router = Router();

// Lista formas de pagamento (autenticado)
router.get('/', autenticar, listPaymentMethods);

// Cria ou atualiza forma de pagamento (somente gerente)
router.post('/', autenticar, autorizar([PapelUsuario.GERENTE]), upsertPaymentMethod);

export default router;