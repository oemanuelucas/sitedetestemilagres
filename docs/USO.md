# Guia de Uso da Aplicação de Registro de Vendas

Este guia foi pensado para pessoas que não têm familiaridade com tecnologia.  Ele explica passo a passo como utilizar o sistema no seu dia a dia.  Todas as telas estão em português e os valores monetários são exibidos em Real (R$).

## Acessando o sistema

1. Abra o navegador (Google Chrome, Firefox ou Safari) e digite o endereço da sua aplicação, por exemplo: `http://localhost:3000` ou o domínio fornecido pelo responsável técnico.
2. Você verá a tela de **login**.  Informe seu e‑mail e senha.  Caso tenha esquecido a senha, clique em **Esqueci minha senha**, informe seu e‑mail e siga as instruções recebidas por e‑mail para redefinir.

## Navegação principal

Depois de entrar, o menu lateral (ou superior em telas menores) apresenta as seguintes opções:

* **Dashboard** – resumo do dia/mês para você ou para toda a loja (caso seja gerente).  Mostra o total vendido até agora, número de vendas, ticket médio, comparativos com a meta e alertas de vendas pendentes.
* **Nova Venda** – formulário para registrar uma nova venda de forma rápida.
* **Minhas Vendas** – lista de todas as suas vendas (ou de toda a equipe se você for gerente).  Permite filtrar por data, valor, forma de pagamento e status.
* **Relatórios** – acesso aos relatórios diário e mensal, com filtros e opções de exportação.
* **Configurações** – (somente para gerentes) configure a loja, métodos de pagamento, metas e usuários.

## Registrando uma venda

1. Clique em **Nova Venda**.  Será exibido um formulário simples.
2. **Nome ou descrição**: escreva o nome do produto, serviço ou cliente (ex.: “Camiseta Preta”, “Serviço de conserto”, “Maria da Silva”).
3. **Valor**: digite o valor bruto da venda em reais (use ponto ou vírgula como separador de decimais).  Valores negativos não são permitidos.
4. **Desconto**: caso tenha concedido desconto, informe o valor.  O sistema calcula automaticamente o valor líquido.
5. **Forma de pagamento**: selecione uma das opções (Dinheiro, Cartão de Crédito, PIX, etc.).  O gerente pode adicionar novas formas de pagamento se necessário.
6. **Status**: deixe como “Pago” se o cliente pagou na hora, escolha “Pendente” caso tenha ficado fiado ou “Estornado” se a venda foi cancelada.
7. **Foto**: você pode tirar uma foto do produto ou do comprovante.  Clique em **Selecionar arquivo** ou **Usar câmera**, escolha/tire a foto e espere o upload.  Imagens acima de 4 MB não serão aceitas.
8. **Observações**: campo opcional para anotar detalhes (ex.: código de pedido, informações adicionais).
9. Clique em **Salvar**.  Você verá uma mensagem de sucesso e a venda passará a aparecer em **Minhas Vendas**.

## Editando ou excluindo uma venda

Na lista de vendas (**Minhas Vendas**), localize a venda que deseja alterar.  Clique no ícone de lápis para editar ou na lixeira para excluir.  Você só pode editar ou excluir vendas feitas por você; o gerente pode editar/excluir qualquer venda da loja.  Todas as alterações são registradas no histórico de auditoria para segurança.

## Consultando relatórios

Na seção **Relatórios**, escolha **Relatório Diário** ou **Relatório Mensal**.

* **Relatório Diário** – Selecione a data desejada e clique em **Gerar**.  O sistema mostra os totais do dia, quantidade de vendas, ticket médio, gráficos de barras/pizza e a lista top 5 de itens vendidos.  Você pode exportar os dados clicando em **Exportar** e escolhendo CSV, Excel (XLSX) ou PDF.
* **Relatório Mensal** – Escolha o ano e o mês.  O relatório exibe o acumulado, a evolução diária (gráfico de linha) e comparações com o mês anterior.  Também é possível exportar.

Os relatórios diários e mensais podem ser enviados automaticamente por e‑mail ao final do dia ou do mês, caso o gerente tenha configurado essa funcionalidade nas **Configurações**.

## Dashboard e Metas

Na tela **Dashboard** você acompanha, em tempo real, os indicadores chave.  Se você for vendedor, verá apenas seu desempenho; se for gerente, verá o consolidado da loja e um ranking de vendedores.

No topo, há uma barra mostrando a meta mensal e o quanto já foi alcançado.  Metas podem ser definidas pelo gerente na tela de **Configurações**.

## Configurações da Loja

Apenas usuários com papel de **Gerente/Administrador** têm acesso às configurações.  Nessa área é possível:

* Editar nome, logotipo e CNPJ da loja.
* Alterar o fuso‑horário (padrão America/Sao_Paulo) e a moeda (sempre R$).
* Gerenciar **Formas de Pagamento**: adicionar novas, renomear ou arquivar.
* Definir **Metas** globais e individuais para cada vendedor (por mês).
* Gerenciar **Usuários**: criar novos vendedores ou financeiro, alterar papel, redefinir senha e desativar contas.
* Configurar **Notificações e Envios**: ativar envio automático de relatórios diário/mensal, escolher o horário (23h59 por padrão) e quem deve receber (gerente, vendedores, financeiro).

## Dicas de Segurança

* Nunca compartilhe sua senha com outras pessoas.
* Sempre faça logout ao terminar de usar o sistema, especialmente em computadores públicos.
* Utilize senhas fortes (mínimo 8 caracteres, com letras, números e símbolos).

## Suporte

Em caso de dúvidas ou problemas técnicos, entre em contato com o suporte da sua empresa ou com o responsável pelo TI.  Este projeto inclui logs e auditoria para que eventuais inconsistências possam ser investigadas com segurança.