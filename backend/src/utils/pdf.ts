import PDFDocument from 'pdfkit';
import { RelatorioDiario, RelatorioMensal } from './report';
import { PrismaClient } from '@prisma/client';
import dayjs from 'dayjs';

const prisma = new PrismaClient();

interface PdfParams {
  tipo: 'diario' | 'mensal';
  relatorio: RelatorioDiario | RelatorioMensal;
  lojaId: string;
  data?: Date;
  ano?: number;
  mes?: number;
  responsavel: string;
}

/**
 * Gera um PDF contendo os dados do relatório.  O layout inclui cabeçalho com o logotipo da loja, nome, período
 * selecionado e data/hora de geração.  As tabelas são desenhadas de forma simples para garantir legibilidade.
 */
export async function gerarPdf(params: PdfParams): Promise<Buffer> {
  const loja = await prisma.loja.findUnique({ where: { id: params.lojaId } });
  if (!loja) throw new Error('Loja não encontrada');
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const chunks: Uint8Array[] = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  doc.on('end', () => {});
  // Cabeçalho
  doc.fontSize(18).text(loja.nome, { align: 'left' });
  if (loja.cnpj) {
    doc.fontSize(10).text(`CNPJ: ${loja.cnpj}`, { align: 'left' });
  }
  const periodoTexto = params.tipo === 'diario' && params.data
    ? dayjs(params.data).format('DD/MM/YYYY')
    : params.tipo === 'mensal' && params.ano && params.mes
    ? `${String(params.mes).padStart(2, '0')}/${params.ano}`
    : '';
  doc.fontSize(12).text(`Relatório ${params.tipo === 'diario' ? 'Diário' : 'Mensal'} – ${periodoTexto}`, { align: 'left' });
  doc.fontSize(10).text(`Gerado em: ${dayjs().format('DD/MM/YYYY HH:mm')}`, { align: 'left' });
  doc.fontSize(10).text(`Responsável: ${params.responsavel}`, { align: 'left' });
  doc.moveDown();
  // Totais
  const rel: any = params.relatorio;
  doc.fontSize(12).text(`Total Bruto: R$ ${rel.totalBruto.toFixed(2)}`);
  doc.fontSize(12).text(`Descontos: R$ ${rel.descontos.toFixed(2)}`);
  doc.fontSize(12).text(`Total Líquido: R$ ${rel.totalLiquido.toFixed(2)}`);
  doc.fontSize(12).text(`Número de Vendas: ${rel.numeroVendas}`);
  doc.fontSize(12).text(`Ticket Médio: R$ ${rel.ticketMedio.toFixed(2)}`);
  doc.moveDown();
  // Quebra por forma de pagamento
  doc.fontSize(14).text('Por Forma de Pagamento', { underline: true });
  doc.moveDown(0.2);
  rel.porFormaPagamento.forEach((item: any) => {
    doc.fontSize(10).text(`${item.nome}: R$ ${item.valor.toFixed(2)} (${item.percentual.toFixed(1)}%)`);
  });
  doc.moveDown();
  // Quebra por vendedor
  doc.fontSize(14).text('Por Vendedor', { underline: true });
  doc.moveDown(0.2);
  rel.porVendedor.forEach((item: any) => {
    doc.fontSize(10).text(`${item.nome}: R$ ${item.valor.toFixed(2)} (${item.percentual.toFixed(1)}%)`);
  });
  if (params.tipo === 'mensal' && (rel as any).evolucaoDiaria) {
    doc.addPage();
    doc.fontSize(14).text('Evolução Diária', { underline: true });
    doc.moveDown(0.5);
    (rel as any).evolucaoDiaria.forEach((dia: any) => {
      doc.fontSize(10).text(`${dayjs(dia.data).format('DD/MM')}: R$ ${dia.valor.toFixed(2)}`);
    });
  }
  doc.end();
  return Buffer.concat(chunks);
}