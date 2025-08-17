import { Request, Response } from 'express';
import { gerarRelatorioDiario, gerarRelatorioMensal } from '../utils/report';
import { gerarPdf } from '../utils/pdf';
import { enviarEmail } from '../utils/email';
import { PrismaClient } from '@prisma/client';
import dayjs from 'dayjs';
import { stringify } from 'csv-stringify/sync';
import ExcelJS from 'exceljs';

const prisma = new PrismaClient();

export const getDailyReport = async (req: Request, res: Response) => {
  const { data } = req.query as { data?: string };
  if (!data) return res.status(400).json({ message: 'Parâmetro data é obrigatório' });
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const relatorio = await gerarRelatorioDiario(dayjs(data).toDate(), lojaId);
  return res.json(relatorio);
};

export const getMonthlyReport = async (req: Request, res: Response) => {
  const { ano, mes } = req.query as any;
  if (!ano || !mes) return res.status(400).json({ message: 'Parâmetros ano e mes são obrigatórios' });
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const relatorio = await gerarRelatorioMensal(parseInt(ano, 10), parseInt(mes, 10), lojaId);
  return res.json(relatorio);
};

export const generateDailyReport = async (req: Request, res: Response) => {
  const { data } = req.body as { data?: string }; // data no corpo da requisição
  if (!data) return res.status(400).json({ message: 'Data é obrigatória' });
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const relatorio = await gerarRelatorioDiario(dayjs(data).toDate(), lojaId);
  // Gerar PDF
  const pdfBuffer = await gerarPdf({ tipo: 'diario', relatorio, lojaId, data: dayjs(data).toDate(), responsavel: (req as any).usuario?.nome });
  // Enviar e-mail aos gerentes e vendedores (exemplo: todos da loja)
  const usuarios = await prisma.usuario.findMany({
    where: {
      usuarios: { some: { lojaId } },
      papel: { in: ['GERENTE', 'VENDEDOR'] },
    },
  });
  const emails = usuarios.map((u) => u.email);
  await enviarEmail({
    to: emails,
    subject: `Relatório Diário – ${dayjs(data).format('DD/MM/YYYY')}`,
    text: 'Segue em anexo o relatório diário.',
    attachments: [
      {
        filename: `relatorio-diario-${dayjs(data).format('YYYY-MM-DD')}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
  return res.json({ message: 'Relatório diário gerado e enviado por e‑mail' });
};

export const generateMonthlyReport = async (req: Request, res: Response) => {
  const { ano, mes } = req.body as any;
  if (!ano || !mes) return res.status(400).json({ message: 'Parâmetros ano e mes são obrigatórios' });
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  const relatorio = await gerarRelatorioMensal(parseInt(ano, 10), parseInt(mes, 10), lojaId);
  const pdfBuffer = await gerarPdf({ tipo: 'mensal', relatorio, lojaId, ano: parseInt(ano, 10), mes: parseInt(mes, 10), responsavel: (req as any).usuario?.nome });
  const usuarios = await prisma.usuario.findMany({
    where: {
      usuarios: { some: { lojaId } },
      papel: { in: ['GERENTE', 'VENDEDOR'] },
    },
  });
  const emails = usuarios.map((u) => u.email);
  await enviarEmail({
    to: emails,
    subject: `Relatório Mensal – ${String(mes).padStart(2, '0')}/${ano}`,
    text: 'Segue em anexo o relatório mensal.',
    attachments: [
      {
        filename: `relatorio-mensal-${ano}-${String(mes).padStart(2, '0')}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
  return res.json({ message: 'Relatório mensal gerado e enviado por e‑mail' });
};

/**
 * Exporta relatório diário ou mensal em CSV, XLSX ou PDF.
 */
export const exportReport = async (req: Request, res: Response) => {
  const { formato, tipo } = req.params as { formato: string; tipo: string };
  // Query parameters para data ou mes/ano
  const { data, ano, mes } = req.query as any;
  const lojaId = (req as any).usuarioLojaId || (req as any).usuario?.lojaId;
  let relatorio: any;
  if (tipo === 'diario') {
    if (!data) return res.status(400).json({ message: 'Parâmetro data é obrigatório' });
    relatorio = await gerarRelatorioDiario(dayjs(data).toDate(), lojaId);
  } else if (tipo === 'mensal') {
    if (!ano || !mes) return res.status(400).json({ message: 'Parâmetros ano e mes são obrigatórios' });
    relatorio = await gerarRelatorioMensal(parseInt(ano, 10), parseInt(mes, 10), lojaId);
  } else {
    return res.status(400).json({ message: 'Tipo inválido' });
  }
  if (formato === 'pdf') {
    const pdfBuffer = await gerarPdf({
      tipo: tipo as any,
      relatorio,
      lojaId,
      data: data ? dayjs(data).toDate() : undefined,
      ano: ano ? parseInt(ano, 10) : undefined,
      mes: mes ? parseInt(mes, 10) : undefined,
      responsavel: (req as any).usuario?.nome,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${tipo}-${formato}.pdf"`);
    return res.send(pdfBuffer);
  } else if (formato === 'csv') {
    // Cria CSV a partir de porVendedor e porFormaPagamento
    const records: any[] = [];
    records.push(['Categoria', 'Nome', 'Valor', 'Percentual']);
    relatorio.porFormaPagamento.forEach((item: any) => {
      records.push(['Forma de pagamento', item.nome, item.valor, item.percentual]);
    });
    relatorio.porVendedor.forEach((item: any) => {
      records.push(['Vendedor', item.nome, item.valor, item.percentual]);
    });
    const csv = stringify(records, { delimiter: ';' });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${tipo}.csv"`);
    return res.send(csv);
  } else if (formato === 'xlsx') {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Relatório');
    ws.columns = [
      { header: 'Categoria', key: 'categoria', width: 25 },
      { header: 'Nome', key: 'nome', width: 25 },
      { header: 'Valor', key: 'valor', width: 15 },
      { header: 'Percentual', key: 'percentual', width: 15 },
    ];
    relatorio.porFormaPagamento.forEach((item: any) => {
      ws.addRow({ categoria: 'Forma de pagamento', nome: item.nome, valor: item.valor, percentual: item.percentual });
    });
    relatorio.porVendedor.forEach((item: any) => {
      ws.addRow({ categoria: 'Vendedor', nome: item.nome, valor: item.valor, percentual: item.percentual });
    });
    const buffer = await wb.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${tipo}.xlsx"`);
    return res.send(Buffer.from(buffer));
  } else {
    return res.status(400).json({ message: 'Formato inválido' });
  }
};