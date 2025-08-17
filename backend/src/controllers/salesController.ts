import { Request, Response } from 'express';
import { PrismaClient, StatusVenda, Prisma } from '@prisma/client';
import dayjs from 'dayjs';
import { uploadParaS3 } from '../utils/s3';

const prisma = new PrismaClient();

// Utilidade para converter string para status enum
function parseStatus(status: any): StatusVenda | undefined {
  if (!status) return undefined;
  if (status === 'PAGO' || status === 'PENDENTE' || status === 'ESTORNADO') return status;
  return undefined;
}

/**
 * Lista vendas com filtros e paginação.  Vendedores veem apenas suas vendas.
 */
export const listSales = async (req: Request, res: Response) => {
  const usuario = (req as any).usuario!;
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const {
    dataInicio,
    dataFim,
    vendedorId,
    formaPagamentoId,
    status,
    q,
    pagina = '1',
    limite = '20',
  } = req.query as any;
  const page = parseInt(pagina as string, 10) || 1;
  const limit = Math.min(parseInt(limite as string, 10) || 20, 100);
  const where: Prisma.VendaWhereInput = {
    lojaId,
  };
  if (usuario.papel !== 'GERENTE' && usuario.papel !== 'FINANCEIRO') {
    where.vendedorId = usuario.id;
  } else if (vendedorId) {
    where.vendedorId = vendedorId as string;
  }
  if (formaPagamentoId) where.formaPagamentoId = formaPagamentoId as string;
  const statusEnum = parseStatus(status);
  if (statusEnum) where.status = statusEnum;
  if (dataInicio || dataFim) {
    where.dataHora = {};
    if (dataInicio) (where.dataHora as any).gte = dayjs(dataInicio as string).startOf('day').toDate();
    if (dataFim) (where.dataHora as any).lte = dayjs(dataFim as string).endOf('day').toDate();
  }
  if (q) where.nome = { contains: q as string, mode: 'insensitive' };
  const [total, vendas] = await prisma.$transaction([
    prisma.venda.count({ where }),
    prisma.venda.findMany({
      where,
      orderBy: { dataHora: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        formaPagamento: { select: { id: true, nome: true } },
        vendedor: { select: { id: true, nome: true } },
      },
    }),
  ]);
  return res.json({ vendas, total, pagina: page, limite: limit });
};

/**
 * Cria uma nova venda.  Usa o campo "file" do req.file para foto (se houver).  Valor líquido é calculado.
 */
export const createSale = async (req: Request, res: Response) => {
  const usuario = (req as any).usuario!;
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const { nome, valorBruto, desconto, formaPagamentoId, status, observacoes } = req.body;
  if (!nome || !valorBruto || !formaPagamentoId) {
    return res.status(400).json({ message: 'Nome, valorBruto e formaPagamentoId são obrigatórios' });
  }
  const valorBrutoNum = parseFloat(valorBruto);
  const descontoNum = desconto ? parseFloat(desconto) : 0;
  if (isNaN(valorBrutoNum) || valorBrutoNum < 0) {
    return res.status(400).json({ message: 'Valor inválido' });
  }
  if (desconto && (isNaN(descontoNum) || descontoNum < 0)) {
    return res.status(400).json({ message: 'Desconto inválido' });
  }
  const valorLiquido = Math.max(valorBrutoNum - descontoNum, 0);
  let fotoUrl: string | undefined;
  // upload da imagem (se houver)
  const file = (req as any).file as Express.Multer.File | undefined;
  if (file) {
    try {
      fotoUrl = await uploadParaS3(file);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'Erro ao subir foto' });
    }
  }
  const novo = await prisma.venda.create({
    data: {
      nome,
      valorBruto: valorBrutoNum,
      desconto: descontoNum,
      valorLiquido,
      formaPagamentoId,
      status: parseStatus(status) || StatusVenda.PAGO,
      observacoes: observacoes || undefined,
      fotoUrl,
      vendedorId: usuario.id,
      lojaId,
    },
  });
  return res.status(201).json(novo);
};

/**
 * Obtém detalhes de uma venda pelo ID.  Respeita RBAC.
 */
export const getSale = async (req: Request, res: Response) => {
  const { id } = req.params;
  const usuario = (req as any).usuario!;
  const venda = await prisma.venda.findUnique({
    where: { id },
    include: {
      formaPagamento: { select: { id: true, nome: true } },
      vendedor: { select: { id: true, nome: true } },
    },
  });
  if (!venda) return res.status(404).json({ message: 'Venda não encontrada' });
  if (usuario.papel === 'VENDEDOR' && venda.vendedorId !== usuario.id) {
    return res.status(403).json({ message: 'Acesso negado' });
  }
  return res.json(venda);
};

/**
 * Atualiza uma venda existente.  Somente o vendedor que a criou ou o gerente podem editar.
 */
export const updateSale = async (req: Request, res: Response) => {
  const { id } = req.params;
  const usuario = (req as any).usuario!;
  const venda = await prisma.venda.findUnique({ where: { id } });
  if (!venda) return res.status(404).json({ message: 'Venda não encontrada' });
  if (usuario.papel === 'VENDEDOR' && venda.vendedorId !== usuario.id) {
    return res.status(403).json({ message: 'Acesso negado' });
  }
  const { nome, valorBruto, desconto, formaPagamentoId, status, observacoes } = req.body;
  const updates: any = {};
  if (nome) updates.nome = nome;
  if (valorBruto !== undefined) {
    const val = parseFloat(valorBruto);
    if (isNaN(val) || val < 0) return res.status(400).json({ message: 'Valor inválido' });
    updates.valorBruto = val;
  }
  if (desconto !== undefined) {
    const disc = parseFloat(desconto);
    if (isNaN(disc) || disc < 0) return res.status(400).json({ message: 'Desconto inválido' });
    updates.desconto = disc;
  }
  if (updates.valorBruto !== undefined || updates.desconto !== undefined) {
    const valBruto = updates.valorBruto !== undefined ? updates.valorBruto : Number(venda.valorBruto);
    const discVal = updates.desconto !== undefined ? updates.desconto : Number(venda.desconto || 0);
    updates.valorLiquido = Math.max(valBruto - discVal, 0);
  }
  if (formaPagamentoId) updates.formaPagamentoId = formaPagamentoId;
  const stat = parseStatus(status);
  if (stat) updates.status = stat;
  if (observacoes !== undefined) updates.observacoes = observacoes;
  // Foto
  const file = (req as any).file as Express.Multer.File | undefined;
  if (file) {
    try {
      const fotoUrl = await uploadParaS3(file);
      updates.fotoUrl = fotoUrl;
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'Erro ao subir foto' });
    }
  }
  const atualizada = await prisma.venda.update({ where: { id }, data: updates });
  return res.json(atualizada);
};

/**
 * Remove uma venda.  Apenas o vendedor original ou gerente podem excluir.
 */
export const deleteSale = async (req: Request, res: Response) => {
  const { id } = req.params;
  const usuario = (req as any).usuario!;
  const venda = await prisma.venda.findUnique({ where: { id } });
  if (!venda) return res.status(404).json({ message: 'Venda não encontrada' });
  if (usuario.papel === 'VENDEDOR' && venda.vendedorId !== usuario.id) {
    return res.status(403).json({ message: 'Acesso negado' });
  }
  await prisma.venda.delete({ where: { id } });
  return res.json({ message: 'Venda excluída' });
};