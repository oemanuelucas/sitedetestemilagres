import { PrismaClient, StatusVenda, PapelUsuario } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dayjs from 'dayjs';

const prisma = new PrismaClient();

// Número de vendas aleatórias geradas no seed
const SEED_SALES_COUNT = 50;

export async function seed() {
  console.log('Populando a base de dados...');
  // Remove dados existentes (apenas para dev/seed).  Em produção, remova estas linhas.
  await prisma.auditoria.deleteMany();
  await prisma.venda.deleteMany();
  await prisma.formaPagamento.deleteMany();
  await prisma.usuariosLojas.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.meta.deleteMany();
  await prisma.loja.deleteMany();

  // Cria loja
  const loja = await prisma.loja.create({
    data: {
      nome: 'Loja Exemplo',
      cnpj: '00.000.000/0001-00',
      timezone: 'America/Sao_Paulo',
      moeda: 'BRL'
    }
  });

  // Função utilitária para gerar hash de senha
  const hashSenha = async (senha: string) => bcrypt.hash(senha, 10);

  // Cria usuário gerente
  const gerenteSenha = await hashSenha('admin123');
  const gerente = await prisma.usuario.create({
    data: {
      nome: 'Administrador',
      email: 'admin@loja.com',
      senhaHash: gerenteSenha,
      papel: PapelUsuario.GERENTE,
      usuarios: {
        create: {
          lojaId: loja.id,
          papel: PapelUsuario.GERENTE
        }
      }
    }
  });

  // Cria vendedores de exemplo
  const vendedores: { id: string; nome: string }[] = [];
  for (let i = 1; i <= 5; i++) {
    const senha = await hashSenha('vendedor123');
    const usuario = await prisma.usuario.create({
      data: {
        nome: `Vendedor ${i}`,
        email: `vendedor${i}@loja.com`,
        senhaHash: senha,
        papel: PapelUsuario.VENDEDOR,
        usuarios: {
          create: {
            lojaId: loja.id,
            papel: PapelUsuario.VENDEDOR
          }
        }
      }
    });
    vendedores.push({ id: usuario.id, nome: usuario.nome });
  }

  // Formas de pagamento padrão
  const formas = ['Dinheiro', 'Cartão Crédito', 'Cartão Débito', 'PIX', 'Boleto', 'Transferência', 'Outros'];
  const formaRegistros = [];
  for (const nome of formas) {
    const forma = await prisma.formaPagamento.create({
      data: {
        nome,
        lojaId: loja.id
      }
    });
    formaRegistros.push(forma);
  }

  // Gera vendas aleatórias para o mês atual
  const hoje = dayjs();
  const primeiroDiaMes = hoje.startOf('month');
  for (let i = 0; i < SEED_SALES_COUNT; i++) {
    const vendedor = vendedores[Math.floor(Math.random() * vendedores.length)];
    const forma = formaRegistros[Math.floor(Math.random() * formaRegistros.length)];
    // Data aleatória no mês
    const diasNoMes = hoje.daysInMonth();
    const diaAleatorio = Math.floor(Math.random() * diasNoMes) + 1;
    const data = primeiroDiaMes.date(diaAleatorio).hour(Math.floor(Math.random() * 24)).minute(Math.floor(Math.random() * 60));
    const valorBruto = parseFloat((Math.random() * 500 + 10).toFixed(2));
    const desconto = Math.random() < 0.3 ? parseFloat((Math.random() * 20).toFixed(2)) : 0;
    const valorLiquido = Math.max(valorBruto - desconto, 0);
    const status = Math.random() < 0.85 ? StatusVenda.PAGO : (Math.random() < 0.5 ? StatusVenda.PENDENTE : StatusVenda.ESTORNADO);
    const nomeVenda = `Produto ${i + 1}`;
    await prisma.venda.create({
      data: {
        vendedorId: vendedor.id,
        lojaId: loja.id,
        formaPagamentoId: forma.id,
        dataHora: data.toDate(),
        nome: nomeVenda,
        valorBruto: valorBruto,
        desconto: desconto,
        valorLiquido: valorLiquido,
        status: status,
        observacoes: Math.random() < 0.2 ? 'Observação exemplo' : null
      }
    });
  }

  console.log('Seed concluído!');
}

// Executa o seed automaticamente quando o arquivo é executado via CLI
if (require.main === module) {
  seed()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}