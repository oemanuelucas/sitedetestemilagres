'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import dayjs from 'dayjs';

interface CategoriaItem {
  id: string;
  nome: string;
  valor: number;
  percentual: number;
}

interface EvolucaoItem {
  data: string;
  valor: number;
}

interface RelatorioMensal {
  totalBruto: number;
  totalLiquido: number;
  descontos: number;
  numeroVendas: number;
  ticketMedio: number;
  porFormaPagamento: CategoriaItem[];
  porVendedor: CategoriaItem[];
  evolucaoDiaria: EvolucaoItem[];
}

export default function RelatorioMensalPage() {
  const [ano, setAno] = useState(dayjs().year());
  const [mes, setMes] = useState(dayjs().month() + 1); // month is 0-indexed
  const [relatorio, setRelatorio] = useState<RelatorioMensal | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchRelatorio = async () => {
    setLoading(true);
    try {
      const res = await api.get('/relatorios/mensal', { params: { ano, mes } });
      setRelatorio(res.data);
    } catch (err) {
      console.error(err);
      setRelatorio(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRelatorio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exportar = (formato: string) => {
    const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/relatorios/export/${formato}/mensal?ano=${ano}&mes=${mes}`;
    window.open(url, '_blank');
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Relatório Mensal</h1>
      <div className="mb-4 flex items-center space-x-2">
        <label>Ano:</label>
        <input
          type="number"
          value={ano}
          onChange={(e) => setAno(parseInt(e.target.value, 10))}
          className="border p-1 rounded w-20"
        />
        <label>Mês:</label>
        <select value={mes} onChange={(e) => setMes(parseInt(e.target.value, 10))} className="border p-1 rounded">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {String(m).padStart(2, '0')}
            </option>
          ))}
        </select>
        <button onClick={fetchRelatorio} className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">
          Gerar
        </button>
      </div>
      {loading && <p>Carregando...</p>}
      {relatorio && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
          <div className="bg-white p-4 rounded shadow">
            <h3 className="font-semibold mb-2">Evolução Diária</h3>
            <ul className="space-y-1">
              {relatorio.evolucaoDiaria.map((item, idx) => (
                <li key={idx} className="flex justify-between text-sm">
                  <span>{dayjs(item.data).format('DD/MM')}</span>
                  <span>R$ {item.valor.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4 space-x-2">
            <button onClick={() => exportar('csv')} className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700">Exportar CSV</button>
            <button onClick={() => exportar('xlsx')} className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700">Exportar XLSX</button>
            <button onClick={() => exportar('pdf')} className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700">Exportar PDF</button>
          </div>
        </div>
      )}
    </div>
  );
}