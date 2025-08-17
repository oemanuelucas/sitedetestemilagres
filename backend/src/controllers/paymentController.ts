import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const listPaymentMethods = async (req: Request, res: Response) => {
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const formas = await prisma.formaPagamento.findMany({
    where: { lojaId },
    orderBy: { nome: 'asc' },
  });
  return res.json(formas);
};

export const upsertPaymentMethod = async (req: Request, res: Response) => {
  const { id, nome, ativa } = req.body;
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  if (!nome) return res.status(400).json({ message: 'Nome é obrigatório' });
  if (!id) {
    const forma = await prisma.formaPagamento.create({ data: { nome, lojaId, ativa: ativa !== false } });
    return res.status(201).json(forma);
  } else {
    const forma = await prisma.formaPagamento.update({ where: { id }, data: { nome, ativa: ativa !== undefined ? Boolean(ativa) : undefined } });
    return res.json(forma);
  }
};