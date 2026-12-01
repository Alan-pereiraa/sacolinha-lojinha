# 0002. Evolution API para o WhatsApp

- Situação: aceita
- Data: 2026-11-15

## Contexto

As revendedoras vendem por grupos de WhatsApp e precisam divulgar novidades e enviar lembretes
de pagamento. A API oficial (WhatsApp Cloud API) cobra por conversa, exige verificação da empresa
na Meta e modelos de mensagem aprovados, e não envia para grupos.

## Decisão

Usar a Evolution API v2 (open source, auto-hospedada) com a conexão `WHATSAPP-BAILEYS`, em que
cada loja conecta o próprio número lendo um QR code.

## Consequências

- Grátis, funciona com grupos e é simples para a revendedora conectar.
- Não oficial: automatizar envios vai contra os termos do WhatsApp, e o número pode ser
  bloqueado. Para reduzir o risco: limite de 15 peças por divulgação, intervalos aleatórios de 3
  a 7 s e a recomendação de usar um número só da loja.
- Precisa de um servidor sempre ligado fora da Vercel (VPS).
- A Evolution API também aceita a Cloud API oficial, então uma troca futura mantém o mesmo
  cliente.
