# Propostas FASTBUILD

Sistema interno que transforma o projeto arquitetônico em PDF na proposta de mão de obra da FASTBUILD, no mesmo layout usado hoje.

## Como funciona

1. Envie o PDF do projeto (uma ou mais pranchas, ou imagens das plantas).
2. O Claude lê cliente, endereço, cidade, áreas por pavimento, lajes e escreve o diagnóstico. Dúvidas aparecem em "Conferir no projeto".
3. Informe o valor por m² de mão de obra até a fase cinza. BDI (15%, incluso no m²) e impostos (20%, somados ao total) já vêm preenchidos e podem ser alterados.
4. Confira o resumo e a prévia ao lado e clique em **Baixar PDF**.

Cronograma, medições quinzenais, logística (acima de 150 km de SP) e Pix com desconto são calculados pelas mesmas regras do gerador anterior (`src/lib/calc`).

Em **Configurações** dá para trocar logo, imagens, cores, textos fixos, contato e valores padrão.

## Colocar no ar na Vercel

1. Em vercel.com, **Add New > Project** e importe este repositório. Não precisa mudar nada no build.
2. Em **Settings > Environment Variables**, crie:
   - `ANTHROPIC_API_KEY`: chave criada em console.anthropic.com (API Keys). A conta precisa de créditos.
   - `APP_PASSWORD`: a senha que você vai usar para entrar.
3. Em **Storage > Create > Blob**, crie um Blob Store e conecte ao projeto. Isso cria o `BLOB_READ_WRITE_TOKEN` sozinho e faz as configurações valerem em qualquer computador.
4. Faça um novo deploy (**Deployments > Redeploy**) para as variáveis valerem.

Sem `APP_PASSWORD` o site publicado fica bloqueado. Sem Blob Store, as configurações ficam salvas só no navegador.

## Custo

A leitura de cada projeto usa a API do Claude (modelo Opus 5.5, US$ 4 por milhão de tokens de entrada e US$ 20 por milhão de saída). Um projeto de 5 a 10 pranchas fica em torno de US$ 0,10 a US$ 0,30. Gerar o PDF e mexer nos valores não usa a API.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha ANTHROPIC_API_KEY e, para o PDF, CHROME_PATH
npm run dev
```

## Estrutura

- `src/lib/calc`: cálculo (valores, BDI, impostos, cronograma, medições, logística).
- `src/lib/proposta-html.ts`: layout da proposta em HTML A4, usado na prévia e no PDF.
- `src/lib/server/extrair.ts`: leitura do projeto com a API do Claude.
- `src/lib/server/pdf.ts`: geração do PDF com Chromium (`@sparticuz/chromium` na Vercel).
- `src/app/api/*`: rotas de login, configurações, leitura do projeto e PDF.
