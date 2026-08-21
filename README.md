# Agendai

Sistema de agendamentos online para nail designers, lash designers, barbeiros
e profissionais autônomos. Sem banco tradicional para horários — a fonte da
verdade de disponibilidade é o Google Calendar da própria profissional.

## O que já está pronto

- **Camada Cliente** (`/[slug]`): fluxo público em 3 passos (serviço →
  profissional → data/hora), com cálculo de horários livres em tempo real,
  confirmação que cria o evento direto no Google Calendar, botão de WhatsApp
  e link de cancelamento.
- **Camada Profissional** (`/painel`): login com Google, agenda do dia,
  cadastro de serviços, cadastro de equipe (respeitando limite do plano,
  cada membro ganha sua própria sub-agenda no Google Calendar), configurações
  (link público, WhatsApp, cor da vitrine).
- **Camada Admin** (`/admin`): dashboard somente leitura — MRR, contagem de
  profissionais por status, agendamentos dos últimos 30 dias. Nenhum botão
  de aprovar/bloquear: tudo é automático via webhook.
- **Webhook Kiwify** (`/api/webhook/kiwify`): valida assinatura HMAC, atualiza
  plano e status da assinatura automaticamente, grava log de auditoria de
  todo evento recebido.

## Antes de colocar no ar

### 1. Banco de dados
Na Vercel: **Project -> Storage -> Create Database -> Postgres**. Isso preenche
`DATABASE_URL` automaticamente nas env vars do projeto.

Depois, rode as migrations:
```bash
npm run db:generate   # gera os arquivos de migration a partir do schema
npm run db:migrate    # aplica no banco
```

### 2. Google Cloud (login + Calendar API)
Veja o passo a passo detalhado em `.env.example`. Resumo:
1. Criar projeto no Google Cloud Console
2. Ativar a Google Calendar API
3. Criar credenciais OAuth (Web application)
4. Configurar a tela de consentimento OAuth

Sobre o modo "Testing" vs verificado: o app pode rodar em modo de teste
imediatamente (até 100 usuários cadastrados manualmente no console), o que já
é suficiente para validar o produto com os primeiros clientes. A submissão
para verificação (necessária para não ter esse limite) pode ser feita em
paralelo — não bloqueia o lançamento.

### 3. Kiwify
No painel: Configurações -> Webhooks, aponte para
`https://seudominio.com/api/webhook/kiwify`. Copie o token/segredo gerado
para `KIWIFY_WEBHOOK_SECRET`.

Importante: o arquivo `app/api/webhook/kiwify/route.ts` tem um mapa
`PLAN_BY_PRODUCT_ID` vazio — preencha com os IDs reais dos seus 3 produtos
(Solo/Equipe/Ilimitado) cadastrados na Kiwify. Use o modo de teste de webhook
da Kiwify para conferir o formato exato do payload antes de ativar em
produção, já que alguns nomes de campo podem variar.

### 4. Variáveis de ambiente
Copie `.env.example` para `.env.local` (desenvolvimento) e configure as
mesmas variáveis no painel da Vercel (produção).

## Rodando localmente
```bash
npm install
npm run dev
```

## Decisões de arquitetura (para você lembrar o porquê)

- Sem banco "pesado" para horários: toda disponibilidade é calculada via
  Google Calendar `freebusy.query` (mais leve que `events.list`, evita
  estourar cota de API conforme a base cresce).
- Existe sim uma tabela `bookings` no Postgres, mas é só uma cópia leve
  para: gerar o link de cancelamento, servir de histórico/relatório, e
  recuperação caso um evento seja apagado sem querer no Google. O Google
  Calendar continua sendo a fonte de verdade para disponibilidade.
- Revalidação no momento da confirmação: se dois clientes tentarem o
  mesmo horário ao mesmo tempo, o segundo recebe erro 409 e é orientado a
  escolher outro — evita agendamento duplicado.
- Admin é somente leitura: nenhuma rota aprova/bloqueia manualmente.
  Único jeito de mudar status de assinatura é o webhook da Kiwify.
