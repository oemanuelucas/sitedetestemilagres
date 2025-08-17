import '../app/globals.css';
import { ReactNode } from 'react';

export const metadata = {
  title: 'Registro de Vendas',
  description: 'Sistema para registrar vendas, gerar relatórios e acompanhar metas.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}