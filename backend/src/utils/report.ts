import { PrismaClient, StatusVenda } from '@prisma/client';
import dayjs from 'dayjs';

const prisma = new PrismaClient();

export interface PorCategoria {
  id: string;
  nome: string;
  valor: number;
  percentual: number;
}

export interface RelatorioDiario {
  totalBruto: number;
  totalLiquido: number;
  descontos: number;
  numeroVendas: number;
  ticketMedio: number;
  porFormaPagamento: PorCategoria[];
  porVendedor: PorCategoria[];
}

export interface RelatorioMensal extends RelatorioDiario {
  evolucaoDiaria: { data: string; valor: number }[];
}

/**
 * Calcula o relatório diário de uma loja para a data fornecida.
 */
export async function gerarRelatorioDiario(data: Date, lojaId: string): Promise<RelatorioDiario> {
  const inicio = dayjs(data).startOf('day').toDate();
  const fim = dayjs(data).endOf('day').toDate();
  // Busca vendas concluídas (inclui pagas, pendentes e estornadas)
  const vendas = await prisma.venda.findMany({
    where: {
      lojaId,
      dataHora: { gte: inicio, lte: fim },
    },
    include: {
      formaPagamento: true,
      vendedor: true,
    },
  });
  let totalBruto = 0;
  let descontos = 0;
  let totalLiquido = 0;
  const contagemForma: Record<string, { id: string; nome: string; valor: number }> = {};
  const contagemVendedor: Record<string, { id: string; nome: string; valor: number }> = {};
  for (const venda of vendas) {
    totalBruto += Number(venda.valorBruto);
    descontos += venda.desconto ? Number(venda.desconto) : 0;
    totalLiquido += Number(venda.valorLiquido);
    const formaId = venda.formaPagamentoId;
    if (!contagemForma[formaId]) {
      contagemForma[formaId] = { id: formaId, nome: venda.formaPagamento.nome, valor: 0 };
    }
    contagemForma[formaId].valor += Number(venda.valorLiquido);
    const vendedorId = venda.vendedorId;
    if (!contagemVendedor[vendedorId]) {
      contagemVendedor[vendedorId] = { id: vendedorId, nome: venda.vendedor.nome, valor: 0 };
    }
    contagemVendedor[vendedorId].valor += Number(venda.valorLiquido);
  }
  const numeroVendas = vendas.length;
  const ticketMedio = numeroVendas > 0 ? totalLiquido / numeroVendas : 0;
  // Converte para arrays e calcula percentuais
  const porFormaPagamento: PorCategoria[] = Object.values(contagemForma).map((item) => ({
    id: item.id,
    nome: item.nome,
    valor: parseFloat(item.valor.toFixed(2)),
    percentual: totalLiquido > 0 ? parseFloat(((item.valor / totalLiquido) * 100).toFixed(2)) : 0,
  }));
  const porVendedor: PorCategoria[] = Object.values(contagemVendedor).map((item) => ({
    id: item.id,
    nome: item.nome,
    valor: parseFloat(item.valor.toFixed(2)),
    percentual: totalLiquido > 0 ? parseFloat(((item.valor / totalLiquido) * 100).toFixed(2)) : 0,
  }));
  return {
    totalBruto: parseFloat(totalBruto.toFixed(2)),
    totalLiquido: parseFloat(totalLiquido.toFixed(2)),
    descontos: parseFloat(descontos.toFixed(2)),
    numeroVendas,
    ticketMedio: parseFloat(ticketMedio.toFixed(2)),
    porFormaPagamento,
    porVendedor,
  };
}

/**
 * Calcula o relatório mensal de uma loja para o ano e mês informados.
 */
export async function gerarRelatorioMensal(ano: number, mes: number, lojaId: string): Promise<RelatorioMensal> {
  const inicio = dayjs(`${ano}-${String(mes).padStart(2, '0')}-01`).startOf('month');
  const fim = inicio.endOf('month');
  const vendas = await prisma.venda.findMany({
    where: {
      lojaId,
      dataHora: { gte: inicio.toDate(), lte: fim.toDate() },
    },
    include: {
      formaPagamento: true,
      vendedor: true,
    },
  });
  let totalBruto = 0;
  let descontos = 0;
  let totalLiquido = 0;
  const contagemForma: Record<string, { id: string; nome: string; valor: number }> = {};
  const contagemVendedor: Record<string, { id: string; nome: string; valor: number }> = {};
  const evolucao: Record<string, number> = {};
  for (const venda of vendas) {
    totalBruto += Number(venda.valorBruto);
    descontos += venda.desconto ? Number(venda.desconto) : 0;
    totalLiquido += Number(venda.valorLiquido);
    // Agrupa por forma de pagamento
    const formaId = venda.formaPagamentoId;
    if (!contagemForma[formaId]) {
      contagemForma[formaId] = { id: formaId, nome: venda.formaPagamento.nome, valor: 0 };
    }
    contagemForma[formaId].valor += Number(venda.valorLiquido);
    // Agrupa por vendedor
    const vendedorId = venda.vendedorId;
    if (!contagemVendedor[vendedorId]) {
      contagemVendedor[vendedorId] = { id: vendedorId, nome: venda.vendedor.nome, valor: 0 };
    }
    contagemVendedor[vendedorId].valor += Number(venda.valorLiquido);
    // Evolução diária
    const dia = dayjs(venda.dataHora).format('YYYY-MM-DD');
    evolucao[dia] = (evolucao[dia] || 0) + Number(venda.valorLiquido);
  }
  const numeroVendas = vendas.length;
  const ticketMedio = numeroVendas > 0 ? totalLiquido / numeroVendas : 0;
  const porFormaPagamento: PorCategoria[] = Object.values(contagemForma).map((item) => ({
    id: item.id,
    nome: item.nome,
    valor: parseFloat(item.valor.toFixed(2)),
    percentual: totalLiquido > 0 ? parseFloat(((item.valor / totalLiquido) * 100).toFixed(2)) : 0,
  }));
  const porVendedor: PorCategoria[] = Object.values(contagemVendedor).map((item) => ({
    id: item.id,
    nome: item.nome,
    valor: parseFloat(item.valor.toFixed(2)),
    percentual: totalLiquido > 0 ? parseFloat(((item.valor / totalLiquido) * 100).toFixed(2)) : 0,
  }));
  // Evolução em array ordenada
  const evolucaoDiaria = Object.keys(evolucao)
    .sort()
    .map((dataChave) => ({ data: dataChave, valor: parseFloat(evolucao[dataChave].toFixed(2)) }));
  return {
    totalBruto: parseFloat(totalBruto.toFixed(2)),
    totalLiquido: parseFloat(totalLiquido.toFixed(2)),
    descontos: parseFloat(descontos.toFixed(2)),
    numeroVendas,
    ticketMedio: parseFloat(ticketMedio.toFixed(2)),
    porFormaPagamento,
    porVendedor,
    evolucaoDiaria,
  };
}