'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';

interface Venda {
  id: string;
  dataHora: string;
  nome: string;
  valorBruto: number;
  desconto: number;
  valorLiquido: number;
  formaPagamento: { id: string; nome: string };
  status: string;
}

export default function VendasPage() {
  const router = useRouter();
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchVendas() {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/');
        return;
      }
      try {
        const res = await api.get('/vendas');
        setVendas(res.data.vendas);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchVendas();
  }, [router]);

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Minhas Vendas</h1>
        <Link
          href="/vendas/novo"
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
        >
          Nova Venda
        </Link>
      </div>
      {loading ? (
        <p>Carregando...</p>
      ) : vendas.length === 0 ? (
        <p>Nenhuma venda encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white shadow rounded">
            <thead>
              <tr>
                <th className="px-4 py-2 text-left">Data</th>
                <th className="px-4 py-2 text-left">Nome</th>
                <th className="px-4 py-2 text-left">Valor</th>
                <th className="px-4 py-2 text-left">Forma</th>
                <th className="px-4 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {vendas.map((venda) => (
                <tr key={venda.id} className="border-t">
                  <td className="px-4 py-2 text-sm">{dayjs(venda.dataHora).format('DD/MM/YYYY HH:mm')}</td>
                  <td className="px-4 py-2 text-sm">{venda.nome}</td>
                  <td className="px-4 py-2 text-sm">R$ {venda.valorLiquido.toFixed(2)}</td>
                  <td className="px-4 py-2 text-sm">{venda.formaPagamento?.nome}</td>
                  <td className="px-4 py-2 text-sm">{venda.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}