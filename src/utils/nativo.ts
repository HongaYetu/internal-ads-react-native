import type { AdNativo, AdNativoImagem, AdNativoVariante, Anuncio } from '../types';

/** A etiqueta obrigatória de um anúncio desenhado por peças. */
export const ETIQUETA_PATROCINADO = 'Patrocinado';

function texto(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return limpo === '' ? null : limpo;
}

function inteiroPositivo(valor: unknown): number | null {
  const n = typeof valor === 'number' ? valor : typeof valor === 'string' ? Number(valor) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** Só `http(s)`: um endereço estranho perde a peça, não o cartão. */
function endereco(valor: unknown): string | null {
  const url = texto(valor);
  return url && /^https?:\/\//i.test(url) ? url : null;
}

function lerImagem(bruto: unknown): AdNativoImagem | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const o = bruto as Record<string, unknown>;

  const variantes: AdNativoVariante[] = [];
  if (Array.isArray(o.variantes)) {
    for (const v of o.variantes) {
      if (!v || typeof v !== 'object') continue;
      const url = endereco((v as Record<string, unknown>).url);
      const largura = inteiroPositivo((v as Record<string, unknown>).largura);
      if (url && largura) variantes.push({ largura, url });
    }
    // O contrato diz «por ordem crescente», mas não se confia na ordem.
    variantes.sort((a, b) => a.largura - b.largura);
  }

  const url = endereco(o.url) ?? variantes[variantes.length - 1]?.url ?? null;
  if (!url) return null;

  return {
    url,
    largura: inteiroPositivo(o.largura),
    altura: inteiroPositivo(o.altura),
    variantes,
  };
}

/**
 * Lê a chave `nativo` de um anúncio. Devolve `null` — «desenha como hoje» —
 * quando a chave não veio, veio a `null`, não é um objecto ou não traz título.
 *
 * Cada peça lê-se **à parte**: uma `imagem` com forma inesperada perde a
 * fotografia, não o título e o botão.
 */
export function lerNativo(anuncio: Pick<Anuncio, 'nativo'> | null | undefined): AdNativo | null {
  const bruto = anuncio?.nativo as unknown;
  if (!bruto || typeof bruto !== 'object') return null;
  const o = bruto as Record<string, unknown>;

  const titulo = texto(o.titulo);
  if (!titulo) return null;

  let cta: AdNativo['cta'] = null;
  if (o.cta && typeof o.cta === 'object') {
    const c = o.cta as Record<string, unknown>;
    const textoDoBotao = texto(c.texto);
    // Um botão sem texto não se desenha: o código não se traduz no cliente.
    if (textoDoBotao) cta = { codigo: texto(c.codigo), texto: textoDoBotao };
  }

  const cor = texto(o.cor_marca);

  return {
    titulo,
    descricao: texto(o.descricao),
    cta,
    imagem: lerImagem(o.imagem),
    logo_url: endereco(o.logo_url),
    anunciante: texto(o.anunciante),
    cor_marca: cor && rgbDeHex(cor) !== null ? cor : null,
  };
}

/**
 * O endereço a pedir para uma caixa com `larguraPx` píxeis **físicos**: a
 * variante mais pequena que chegue. Nenhuma chega → a maior que houver.
 * Em React Native não há `srcset`: mede-se a caixa e pede-se a variante certa.
 */
export function urlDaImagemPara(imagem: AdNativoImagem, larguraPx: number): string {
  const candidatas: AdNativoVariante[] = [...imagem.variantes];
  if (imagem.largura) candidatas.push({ largura: imagem.largura, url: imagem.url });
  candidatas.sort((a, b) => a.largura - b.largura);
  if (candidatas.length === 0 || !(larguraPx > 0)) return imagem.url;
  return candidatas.find((c) => c.largura >= larguraPx)?.url ?? candidatas[candidatas.length - 1]?.url ?? imagem.url;
}

/** `#RGB` ou `#RRGGBB` (com ou sem cardinal) → `[r, g, b]`. `null` se não for uma cor. */
export function rgbDeHex(hex: string | null | undefined): [number, number, number] | null {
  const limpo = (hex ?? '').trim().replace(/^#/, '');
  const seis = limpo.length === 3 ? limpo.replace(/./g, '$&$&') : limpo;
  if (!/^[0-9a-f]{6}$/i.test(seis)) return null;
  const n = parseInt(seis, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

type Rgb = readonly [number, number, number];

/** Luminância relativa (WCAG 2). */
export function luminanciaDe([r, g, b]: Rgb): number {
  const canal = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** Rácio de contraste (WCAG 2) entre duas cores — de 1 a 21. */
export function contrasteEntre(a: Rgb, b: Rgb): number {
  const la = luminanciaDe(a);
  const lb = luminanciaDe(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * O mínimo para a cor da marca servir de botão sobre a superfície da página:
 * 3:1, o que as WCAG pedem a um componente de interface. Abaixo disso o botão
 * some-se no cartão e usa-se a cor primária da app.
 */
export const CONTRASTE_MINIMO_DA_MARCA = 3;

export function marcaTemContraste(marca: Rgb, superficie: Rgb): boolean {
  return contrasteEntre(marca, superficie) >= CONTRASTE_MINIMO_DA_MARCA;
}

/** Texto por cima de um fundo: branco ou preto, o que se ler melhor. */
export function textoClaroSobre(fundo: Rgb): boolean {
  return contrasteEntre([255, 255, 255], fundo) >= contrasteEntre([0, 0, 0], fundo);
}
