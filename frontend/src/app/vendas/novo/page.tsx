'use client';
import { useEffect, useState, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

interface FormaPagamento {
  id: string;
  nome: string;
}

export default function NovaVendaPage() {
  const router = useRouter();
  const [formas, setFormas] = useState<FormaPagamento[]>([]);
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  const [desconto, setDesconto] = useState('');
  const [formaId, setFormaId] = useState('');
  const [status, setStatus] = useState('PAGO');
  const [observacoes, setObservacoes] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    async function carregarFormas() {
      try {
        const res = await api.get('/formas-pagamento');
        setFormas(res.data);
        if (res.data.length > 0) setFormaId(res.data[0].id);
      } catch (err) {
        console.error(err);
      }
    }
    carregarFormas();
  }, []);

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFoto(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    try {
      const formData = new FormData();
      formData.append('nome', nome);
      formData.append('valorBruto', valor);
      if (desconto) formData.append('desconto', desconto);
      formData.append('formaPagamentoId', formaId);
      formData.append('status', status);
      if (observacoes) formData.append('observacoes', observacoes);
      if (foto) formData.append('foto', foto);
      await api.post('/vendas', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      router.push('/vendas');
    } catch (err: any) {
      setErro(err?.response?.data?.message || 'Erro ao criar venda');
    }
  };

  return (
    <div className="p-4 max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Nova Venda</h1>
      {erro && <p className="text-red-500 mb-2">{erro}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium">Nome/Descrição</label>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="mt-1 p-2 border rounded w-full"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Valor (R$)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className="mt-1 p-2 border rounded w-full"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Desconto (R$)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={desconto}
            onChange={(e) => setDesconto(e.target.value)}
            className="mt-1 p-2 border rounded w-full"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Forma de Pagamento</label>
          <select
            value={formaId}
            onChange={(e) => setFormaId(e.target.value)}
            className="mt-1 p-2 border rounded w-full"
          >
            {formas.map((forma) => (
              <option key={forma.id} value={forma.id}>
                {forma.nome}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 p-2 border rounded w-full"
          >
            <option value="PAGO">Pago</option>
            <option value="PENDENTE">Pendente/Fiado</option>
            <option value="ESTORNADO">Estornado</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Foto (opcional)</label>
          <input type="file" accept="image/*" onChange={handleFotoChange} />
        </div>
        <div>
          <label className="block text-sm font-medium">Observações</label>
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            className="mt-1 p-2 border rounded w-full"
            rows={3}
          ></textarea>
        </div>
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          Salvar
        </button>
      </form>
    </div>
  );
}