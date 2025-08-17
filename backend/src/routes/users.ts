import { Router } from 'express';
import { listUsers, upsertUser } from '../controllers/userController';
import { autenticar, autorizar } from '../utils/jwt';
import { PapelUsuario } from '@prisma/client';

const router = Router();

// Lista usuários
router.get('/', autenticar, autorizar([PapelUsuario.GERENTE]), listUsers);

// Cria ou atualiza usuário
router.post('/', autenticar, autorizar([PapelUsuario.GERENTE]), upsertUser);

export default router;