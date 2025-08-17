import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient, PapelUsuario } from '@prisma/client';

const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'changeme';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

export interface AuthenticatedRequest extends Request {
  usuario?: {
    id: string;
    nome: string;
    email: string;
    papel: PapelUsuario;
  };
}

/**
 * Gera um token JWT assinado contendo o id e papel do usuário.
 */
export function gerarToken(usuario: { id: string; papel: PapelUsuario }) {
  return jwt.sign(
    { sub: usuario.id, papel: usuario.papel },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Middleware de autenticação.  Valida o token JWT presente no cabeçalho Authorization.
 * Se válido, consulta o usuário no banco e o injeta em req.usuario.
 */
export async function autenticar(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ message: 'Token ausente' });
  }
  const [, token] = authHeader.split(' ');
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string; papel: PapelUsuario };
    // Consulta o usuário no banco para garantir que ainda exista e esteja ativo
    const usuario = await prisma.usuario.findUnique({ where: { id: payload.sub } });
    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ message: 'Usuário inválido' });
    }
    req.usuario = {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel,
    };
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Token inválido' });
  }
}

/**
 * Middleware de autorização com base no papel do usuário.  Recebe lista de papéis permitidos.
 */
export function autorizar(papeisPermitidos: PapelUsuario[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.usuario) {
      return res.status(401).json({ message: 'Não autenticado' });
    }
    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return res.status(403).json({ message: 'Acesso negado' });
    }
    return next();
  };
}