import { Request, Response } from 'express';
import { PrismaClient, PapelUsuario } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { gerarToken } from '../utils/jwt';
import { enviarEmail } from '../utils/email';

const prisma = new PrismaClient();

export const login = async (req: Request, res: Response) => {
  const { email, senha } = req.body;
  if (!email || !senha) {
    return res.status(400).json({ message: 'E-mail e senha são obrigatórios' });
  }
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  if (!usuario || !usuario.ativo) {
    return res.status(401).json({ message: 'Credenciais inválidas' });
  }
  const senhaOk = await bcrypt.compare(senha, usuario.senhaHash);
  if (!senhaOk) {
    return res.status(401).json({ message: 'Credenciais inválidas' });
  }
  const token = gerarToken({ id: usuario.id, papel: usuario.papel });
  return res.json({
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel,
    },
  });
};

export const forgotPassword = async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'E-mail é obrigatório' });
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  if (usuario) {
    // Gera token de redefinição (neste exemplo simples usamos JWT, mas poderia ser um código aleatório salvo no banco)
    const token = gerarToken({ id: usuario.id, papel: usuario.papel });
    const resetLink = `${process.env.FRONTEND_URL}/resetar-senha?token=${token}`;
    await enviarEmail({
      to: email,
      subject: 'Redefinição de senha',
      text: `Olá,\n\nAcesse o link a seguir para redefinir sua senha: ${resetLink}\n\nSe você não solicitou, ignore este e-mail.`,
    });
  }
  // Sempre retorna 200 para não revelar se o e‑mail existe ou não
  return res.json({ message: 'E-mail enviado, caso o endereço exista em nosso sistema' });
};

export const resetPassword = async (req: Request, res: Response) => {
  const { token, novaSenha } = req.body;
  if (!token || !novaSenha) return res.status(400).json({ message: 'Token e novaSenha são obrigatórios' });
  try {
    // Decodifica o token para obter o id do usuário
    const payload = (require('jsonwebtoken').verify(token, process.env.JWT_SECRET || 'changeme')) as { sub: string };
    const usuario = await prisma.usuario.findUnique({ where: { id: payload.sub } });
    if (!usuario) return res.status(400).json({ message: 'Token inválido' });
    const senhaHash = await bcrypt.hash(novaSenha, 10);
    await prisma.usuario.update({ where: { id: usuario.id }, data: { senhaHash } });
    return res.json({ message: 'Senha redefinida com sucesso' });
  } catch (err) {
    return res.status(400).json({ message: 'Token inválido' });
  }
};