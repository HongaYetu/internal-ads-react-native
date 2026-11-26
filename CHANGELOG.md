# Changelog

Todas as alterações relevantes deste package estão documentadas aqui.

O formato segue [Keep a Changelog](https://keepachangelog.com/) e o versionamento segue [SemVer](https://semver.org/) — com a ressalva (típica de packages `internal-*`) que pode haver breaking changes em releases minor se sincronizados com a central.

## [0.9.0] — 2026-11-26

### Adicionado
- **Anúncios por peças.** O `/serve` passa a trazer a chave `nativo` em cada anúncio (título, descrição, botão de lista fechada, fotografia sem texto com variantes, logótipo, anunciante e cor da marca), e o SDK desenha-a com componentes nativos em vez da imagem com o texto cozido.
  - `<AdNativeSlot>`: o `renderCard` passa a ser **opcional**. Sem ele sai o `<CartaoAnuncioNativo>`: plano, com «Patrocinado», o logótipo e o anunciante, a fotografia em `cover` (na variante mais pequena que chegue para a caixa), o botão com o `cta.texto`, claro e escuro (`useColorScheme`). Props novas: `forma` (`destaque` | `linha`), `cores`, `fontFamily`, `etiqueta`.
  - `<AdNativeSlot>` manda `aceita_nativo: true` no pedido (prop `aceitaNativo`, ligada por omissão).
  - `AdsConfig.aceitaNativo` (`true` por omissão): `false` desliga as peças em toda a app.
  - `NativeAdData` ganha `ctaCodigo`, `imagem`, `corMarca` e `porPecas`; `Anuncio` ganha `nativo`.
  - Exportados: `CartaoAnuncioNativo`, `lerNativo`, `urlDaImagemPara`, `ETIQUETA_PATROCINADO`, `rgbDeHex`, `contrasteEntre`, `marcaTemContraste`, `textoClaroSobre` e os tipos `AdNativo*`, `CoresCartaoNativo`, `FormaCartaoNativo`.
- **Interesses por utilizador.** `useRegistarInteresse()` devolve `registarInteresse(tipo, temas)`: manda um sinal (`compra`, `pesquisa`, `ver_item`, `ver_ecra`, com 1 a 10 temas de até 60 letras) a `POST {baseUrl}/interesses`, sem esperar pela resposta nem mostrar erros. Só em `mode: 'proxy'`, com o `hongayetu/internal-ads-proxy` ≥ 0.13.0. Também em `adsApi.registarInteresse(ctx, tipo, temas)`. Ainda não está ligado a nenhum ecrã.

### Alterado
- `NativeAdData.cta` passa a `string | null`: só é `null` num anúncio por peças que veio sem botão.
- A etiqueta sobreposta ao cartão próprio diz «Patrocinado» nos anúncios por peças (continua «Anúncio.» nos outros).
- Com `renderCard`, um anúncio por peças pode chegar sem fotografia (`imageUrl` a `null`).

### Sem mudança
- Impressão, clique e `tokens`. Um anúncio com `nativo` a `null` desenha-se como na 0.8.0. O `<AdSlot>`, o `<AdView>` e o `<AdInterstitial>` não mudam: continuam com a imagem ou o vídeo prontos.

### Atenção
- O proxy do backend tem de ser o `hongayetu/internal-ads-proxy` ≥ 0.13.0, que deixa passar o `aceita_nativo`.
- Em React Native nada se herda da superfície por baixo: passa as cores do tema da app em `cores` (`superficie` e `primaria` em `#RRGGBB`) e a letra em `fontFamily`.

> As versões 0.2.1 a 0.8.0 não ficaram registadas neste ficheiro.

## [0.2.0] — 2026-05-29

### Adicionado
- **Suporte a vídeo** via `expo-video` (peerDep opcional). `<AdView />` detecta `asset.tipo === 'video'`, prefere `hls_url > url`, usa `thumbnail_url` como poster. Autoplay + muted + loop + sem controles. Se `expo-video` não estiver instalado, renderiza thumbnail estática como fallback.
- **`<AdSlot />`** — wrapper recomendado para inserção em listas (FlatList/ScrollView). Faz lazy mount (só chama `/serve` quando entra no viewport), reserva altura para evitar layout shift, e colapsa a 0px quando não há anúncio.
- **Tipos extendidos** em `AdAsset`: `hls_url`, `thumbnail_url`, `qualities[]`, `status`.
- **Impressão por tipo**: default 1s para imagem, **2s para vídeo** (alinha com IAB MRC). Continua override-able via `impressionDelayMs`.

### Compatível
- Apps que já usam v0.1 continuam a funcionar sem mudanças — `<AdView />` para imagens é idêntico. Vídeo só aparece se o consumer instalar `expo-video`.

## [0.1.0] — 2026-05-29

### Adicionado
- Primeira versão pública.
- `AdsProvider` com configuração `baseUrl + token + mode`.
- `useAd()` hook para servir + tracking manual (impressão + clique).
- `<AdView />` componente auto-tracking (impressão após 1s montado, clique → `Linking.openURL`).
- `useDeviceId()` com persistência via `@react-native-async-storage/async-storage` (peerDep opcional; fallback a UUID de sessão).
- Suporte ao modo `mode: 'proxy'` (recomendado para apps mobile públicas) e `mode: 'direct'` (default).
- Tipos exportados: `Anuncio`, `AdAsset`, `AdTokens`, `AdServeRequest`, `AdsConfig`, `AdsMode`.
- Cliente HTTP low-level exportado como `adsApi` para casos avançados.
