'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';

interface CategoriaItem {
  id: string;
  nome: string;
  valor: number;
  percentual: number;
}

interface RelatorioDiario {
  totalBruto: number;
  totalLiquido: number;
  descontos: number;
  numeroVendas: number;
  ticketMedio: number;
  porFormaPagamento: CategoriaItem[];
  porVendedor: CategoriaItem[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [relatorio, setRelatorio] = useState<RelatorioDiario | null>(null);
  const [loading, setLoading] = useState(true);
  const hoje = dayjs().format('YYYY-MM-DD');

  useEffect(() => {
    async function fetchData() {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/');
        return;
      }
      try {
        const res = await api.get(`/relatorios/diario`, { params: { data: hoje } });
        setRelatorio(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [hoje, router]);

  if (loading) {
    return <div className="p-4">Carregando...</div>;
  }
  if (!relatorio) {
    return <div className="p-4">Não foi possível carregar os dados.</div>;
  }
  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Dashboard - {dayjs(hoje).format('DD/MM/YYYY')}</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="text-gray-500 text-sm">Total Bruto</h2>
          <p className="text-xl font-bold">R$ {relatorio.totalBruto.toFixed(2)}</p>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="text-gray-500 text-sm">Total Líquido</h2>
          <p className="text-xl font-bold">R$ {relatorio.totalLiquido.toFixed(2)}</p>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="text-gray-500 text-sm">Nº de Vendas</h2>
          <p className="text-xl font-bold">{relatorio.numeroVendas}</p>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="text-gray-500 text-sm">Ticket Médio</h2>
          <p className="text-xl font-bold">R$ {relatorio.ticketMedio.toFixed(2)}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded shadow">
          <h3 className="font-semibold mb-2">Por Forma de Pagamento</h3>
          <ul className="space-y-1">
            {relatorio.porFormaPagamento.map((item) => (
              <li key={item.id} className="flex justify-between text-sm">
                <span>{item.nome}</span>
                <span>R$ {item.valor.toFixed(2)} ({item.percentual.toFixed(1)}%)</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h3 className="font-semibold mb-2">Por Vendedor</h3>
          <ul className="space-y-1">
            {relatorio.porVendedor.map((item) => (
              <li key={item.id} className="flex justify-between text-sm">
                <span>{item.nome}</span>
                <span>R$ {item.valor.toFixed(2)} ({item.percentual.toFixed(1)}%)</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}