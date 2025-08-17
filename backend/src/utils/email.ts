import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST;
const port = parseInt(process.env.SMTP_PORT || '587', 10);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const mailFrom = process.env.MAIL_FROM || 'relatorios@localhost';

const transporter = nodemailer.createTransport({
  host,
  port,
  secure: port === 465, // usa TLS se porta 465
  auth: user && pass ? { user, pass } : undefined,
});

interface Attachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

interface EmailParams {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: Attachment[];
}

/**
 * Envia um e‑mail utilizando as configurações SMTP do .env.  Pode incluir anexos (PDF, XLSX etc.).
 */
export async function enviarEmail(params: EmailParams) {
  await transporter.sendMail({
    from: mailFrom,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
    attachments: params.attachments,
  });
}