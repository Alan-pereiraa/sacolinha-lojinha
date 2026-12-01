# 0003. `barcode-detector` para ler códigos

- Situação: aceita
- Data: 2026-11-15

## Contexto

O caixa depende de ler as etiquetas das empresas com a câmera do celular. A API nativa
`BarcodeDetector` existe no Chrome/Android, mas não no Safari do iPhone nem no Firefox.

## Decisão

Usar o pacote `barcode-detector`: ele usa a API nativa quando existe e, quando não existe, o
ZXing-C++ compilado em WebAssembly.

## Consequências

- Funciona no iPhone e no Android sem app nativo.
- A alternativa em WebAssembly aumenta o download; carregue o leitor só na tela do caixa.
- A câmera exige HTTPS ou localhost; para testar no celular durante o desenvolvimento, use
  `next dev --experimental-https`.
