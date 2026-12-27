# CardVault — MVP (fase 1 + scanner com LLM)

App de coleção de cartas TCG para iOS e Android (Expo), sem login.

- **app/** — o aplicativo (Expo + TypeScript + Expo Router + SQLite)
- **backend/** — API pequena (Cloudflare Worker) que identifica a carta usando uma LLM com visão via OpenRouter

> Este código foi escrito sem poder instalar pacotes (o ambiente onde foi criado não tem acesso ao npm). Rode os passos abaixo e, se algo der erro, me mande a mensagem.

## O que já funciona

| Tela | O que faz |
| --- | --- |
| Coleção | Suas cartas (imagem oficial, quantidade), filtro, botão de busca |
| Coleções | Todas as coleções de Pokémon, com progresso; filtros Todas / Com cartas / Sem cartas |
| Checklist da coleção | Todas as cartas do set; as que faltam aparecem apagadas e tracejadas. Toque para marcar que tem, segure para ver detalhes. Filtros Todas / Tenho / Faltam |
| Detalhe | Imagem oficial em alta, dados, preço de referência (quando o TCGdex tiver), suas cópias por estado, adicionar cópia |
| Buscar | Busca por nome no catálogo |
| Escanear | Foto (com recorte) → backend → candidatos com a imagem oficial |
| Ajustes | Idioma do catálogo (en/pt/ja) e backup (exportar por compartilhamento, restaurar colando o texto) |

Catálogo e imagens: [TCGdex](https://tcgdex.dev) (grátis, sem chave). O app mostra sempre a imagem oficial; a foto só serve para identificar.

## 1. Rodar o app no celular (≈5 min)

Precisa de Node.js 20+ no computador e do app **Expo Go** no celular.

```bash
cd app
npm install
npx expo install --fix          # alinha as versões dos pacotes com o Expo
npx expo start
```

Escaneie o QR code com a câmera (iPhone) ou com o Expo Go (Android). Celular e computador na mesma rede Wi-Fi.

Se o Expo Go disser que a versão do SDK não é compatível, atualize o projeto para o SDK mais novo:

```bash
npx expo install expo@latest --fix
```

O scanner só funciona depois do passo 2. Coleções, checklist, busca e coleção já funcionam sem backend.

## 2. Backend + OpenRouter (scanner)

### 2.1 Criar a chave da OpenRouter
1. Crie uma conta em https://openrouter.ai e adicione alguns dólares de crédito (Settings → Credits).
2. Em Settings → Keys, crie uma chave (`sk-or-...`). Dá para colocar um limite de gasto na chave.
3. Escolha o modelo: na lista de modelos, filtre por **entrada de imagem** e **structured outputs**:
   https://openrouter.ai/models?input_modalities=image&supported_parameters=structured_outputs
   Modelos "flash"/"mini" costumam ser baratos e suficientes para ler texto de cartas. Coloque o nome em `backend/wrangler.toml` (`OPENROUTER_MODEL`).

### 2.2 Publicar o backend (Cloudflare Workers, plano grátis)
```bash
cd backend
npm install
npx wrangler login                          # abre o navegador
npx wrangler secret put OPENROUTER_API_KEY  # cole a chave sk-or-...
npx wrangler deploy
```
O deploy mostra uma URL como `https://cardvault-api.SEU-USUARIO.workers.dev`. Teste: abra `<URL>/health`.

### 2.3 Ligar o app ao backend
```bash
cd app
cp .env.example .env     # e coloque a URL do passo anterior em EXPO_PUBLIC_API_URL
npx expo start -c
```

### Como a identificação funciona
1. O app manda a foto recortada (JPEG em base64) para `POST /identificar`.
2. O backend chama a OpenRouter (`/api/v1/chat/completions`, formato compatível com OpenAI) com a imagem em `image_url` (data URL) e `response_format: json_schema` estrito. A LLM só **extrai** nome, número, total do set, código, idioma, holo e confiança. Não adivinha a carta.
3. `provider.require_parameters: true` garante que a requisição só vá para provedores que respeitam o JSON estrito.
4. O backend busca o nome no TCGdex, pontua por número, total do set e código, e devolve até 3 candidatos.
5. Se houver empate entre versões, a LLM recebe a foto + imagens oficiais dos candidatos e escolhe a que bate.
6. O app mostra os candidatos com a imagem oficial; você toca no certo e adiciona.

Para testar o backend no computador antes do deploy: copie `.dev.vars.example` para `.dev.vars`, coloque a chave e rode `npm run dev`.

## Estrutura

```
app/
  app/(tabs)/index.tsx   Coleção
  app/(tabs)/scan.tsx    Escanear
  app/(tabs)/sets.tsx    Coleções
  app/set/[id].tsx       Checklist da coleção
  app/card/[id].tsx      Detalhe da carta
  app/search.tsx         Busca
  app/settings.tsx       Idioma e backup
  lib/db.ts              SQLite (cópias, configurações, backup)
  lib/tcgdex.ts          Cliente do catálogo + URLs de imagem
  lib/api.ts             Chamada ao backend
backend/
  src/index.ts           /identificar (OpenRouter + TCGdex)
```

## Próximos passos (fase 2)
- Câmera ao vivo com moldura (react-native-vision-camera) e OCR no celular antes da LLM
- Preços por estado e em R$ (API de preços + câmbio no backend)
- Valor total da coleção e histórico de preço
- Cache do catálogo no backend; outros jogos (Magic, Yu-Gi-Oh!, One Piece)
