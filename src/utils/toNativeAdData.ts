import type { Anuncio, NativeAdData } from '../types';
import { lerNativo } from './nativo';

/**
 * Normaliza o payload do `Anuncio` em `NativeAdData` para uso em cards nativos.
 *
 * **Com peças** (a chave `nativo`): os textos, o botão, a fotografia sem texto,
 * o logótipo, o anunciante e a cor da marca vêm de lá, e `porPecas` é `true`.
 * Não é preciso asset nenhum — com `aceita_nativo` no pedido, a resposta pode
 * trazer `assets` vazio.
 *
 * **Sem peças** (`nativo` a `null`): o comportamento de sempre. Devolve `null`
 * quando não há nenhum asset utilizável (o `<AdNativeSlot>` trata isto como
 * no-fill), e de resto:
 * - `headline`: `asset.texto_titulo` > `anuncio.nome`
 * - `cta`: `asset.texto_cta` > `"Saber mais"`
 * - `descricao`/`imageUrl`/`logoUrl`/`anunciante`/`url`: pass-through (nullable)
 */
export function toNativeAdData(anuncio: Anuncio): NativeAdData | null {
  const pecas = lerNativo(anuncio);

  if (pecas) {
    return {
      headline: pecas.titulo,
      descricao: pecas.descricao,
      cta: pecas.cta?.texto ?? null,
      ctaCodigo: pecas.cta?.codigo ?? null,
      imageUrl: pecas.imagem?.url ?? null,
      imagem: pecas.imagem,
      imageLargura: pecas.imagem?.largura ?? null,
      imageAltura: pecas.imagem?.altura ?? null,
      logoUrl: pecas.logo_url ?? anuncio.logo_url ?? null,
      anunciante: pecas.anunciante ?? anuncio.anunciante ?? null,
      corMarca: pecas.cor_marca,
      porPecas: true,
      url: anuncio.url ?? null,
    };
  }

  const asset = anuncio.assets?.[0];
  if (!asset) return null;

  const headline = (asset.texto_titulo ?? '').trim() || anuncio.nome;
  const cta = (asset.texto_cta ?? '').trim() || 'Saber mais';

  return {
    headline,
    descricao: asset.texto_descricao ?? null,
    cta,
    ctaCodigo: null,
    imageUrl: asset.url,
    imagem: null,
    imageLargura: asset.largura ?? null,
    imageAltura: asset.altura ?? null,
    logoUrl: anuncio.logo_url ?? null,
    anunciante: anuncio.anunciante ?? null,
    corMarca: null,
    porPecas: false,
    url: anuncio.url ?? null,
  };
}
