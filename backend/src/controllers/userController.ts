import { Request, Response } from 'express';
import { PrismaClient, PapelUsuario } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { enviarEmail } from '../utils/email';

const prisma = new PrismaClient();

/**
 * Lista usuários da loja atual.  Permite filtrar por papel e status via query.
 */
export const listUsers = async (req: Request, res: Response) => {
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const { papel, ativo } = req.query as { papel?: string; ativo?: string };
  const where: any = {
    usuarios: {
      some: {
        lojaId,
      },
    },
  };
  if (papel) {
    where.papel = papel as PapelUsuario;
  }
  if (ativo !== undefined) {
    where.ativo = ativo === 'true';
  }
  const usuarios = await prisma.usuario.findMany({
    where,
    select: {
      id: true,
      nome: true,
      email: true,
      papel: true,
      ativo: true,
      criadoEm: true,
    },
  });
  return res.json(usuarios);
};

/**
 * Cria ou atualiza um usuário.  Requer nome, email e papel.  Se for criação, envia senha temporária por e‑mail.
 */
export const upsertUser = async (req: Request, res: Response) => {
  const { id, nome, email, papel, ativo } = req.body;
  if (!nome || !email || !papel) {
    return res.status(400).json({ message: 'Nome, e-mail e papel são obrigatórios' });
  }
  const papelEnum = papel as PapelUsuario;
  if (!Object.values(PapelUsuario).includes(papelEnum)) {
    return res.status(400).json({ message: 'Papel inválido' });
  }
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  if (!id) {
    // Criação
    // Gera senha temporária
    const senhaTemp = Math.random().toString(36).substring(2, 10);
    const senhaHash = await bcrypt.hash(senhaTemp, 10);
    const user = await prisma.usuario.create({
      data: {
        nome,
        email,
        senhaHash,
        papel: papelEnum,
        usuarios: {
          create: {
            lojaId,
            papel: papelEnum,
          },
        },
      },
    });
    // Envia e‑mail com senha temporária
    await enviarEmail({
      to: email,
      subject: 'Conta criada',
      text: `Olá ${nome},\n\nSua conta foi criada no sistema de vendas.\nLogin: ${email}\nSenha temporária: ${senhaTemp}\nPor favor, faça login e troque a senha assim que possível.`,
    });
    return res.status(201).json({ id: user.id });
  } else {
    // Atualização
    const user = await prisma.usuario.update({
      where: { id },
      data: {
        nome,
        email,
        papel: papelEnum,
        ativo: ativo === undefined ? undefined : Boolean(ativo),
      },
    });
    return res.json({ id: user.id });
  }
};