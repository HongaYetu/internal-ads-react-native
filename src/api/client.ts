import type { AdServeRequest, AdServeResponse, TipoDeInteresse, VideoEvent } from '../types';

/**
 * Cliente HTTP fino para a API v2 de anúncios. Não é uma classe — funções
 * puras que recebem `baseUrl + token + deviceId`. Mantém o pacote sem estado
 * (o `AdsProvider` segura essa info via Context).
 */

type ClientCtx = {
  baseUrl: string;
  token: string;
  deviceId: string | null;
};

class AdsApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'AdsApiError';
  }
}

async function post<T>(ctx: ClientCtx, path: string, body: Record<string, unknown>): Promise<T> {
  const url = `${ctx.baseUrl}${path}`;
  // eslint-disable-next-line no-console
  console.log('[hongayetu/ads] api.post →', { url, body });
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ctx.token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[hongayetu/ads] api.post: fetch falhou', { url, erro: String(e) });
    throw new AdsApiError(`Network: ${String(e)}`, 0);
  }

  const data = await res.json().catch(() => ({}));
  // eslint-disable-next-line no-console
  console.log('[hongayetu/ads] api.post ←', { url, status: res.status, estado: data?.estado, data });
  if (!res.ok || data?.estado === 'erro') {
    throw new AdsApiError(
      data?.texto || `HTTP ${res.status}`,
      res.status,
    );
  }
  return data?.data ?? data;
}

export async function serve(
  ctx: ClientCtx,
  req: AdServeRequest,
): Promise<AdServeResponse | null> {
  const data = await post<AdServeResponse | null>(ctx, '/serve', {
    espaco_slug: req.espacoSlug,
    formato_id: req.formatoId ?? null,
    sublocal: req.sublocal ?? null,
    device_id: ctx.deviceId,
    user_age: req.userAge ?? null,
    geo_country: req.geoCountry ?? null,
    slot_width: req.slotWidth ?? null,
    slot_height: req.slotHeight ?? null,
    formatos_aceites: req.formatos ?? null,
    // Só segue quando é verdade: quem não desenha por peças faz exactamente o
    // pedido de sempre.
    ...(req.aceitaNativo ? { aceita_nativo: true } : null),
  });
  return data;
}

export async function trackImpression(ctx: ClientCtx, token: string): Promise<void> {
  await post(ctx, '/impression', {
    token,
    device_id: ctx.deviceId,
  });
}

export async function trackClick(
  ctx: ClientCtx,
  token: string,
): Promise<{ redirect_url: string | null }> {
  return post<{ redirect_url: string | null }>(ctx, '/click', {
    token,
    device_id: ctx.deviceId,
  });
}

export async function trackVideoEvent(
  ctx: ClientCtx,
  token: string,
  event: VideoEvent,
  positionMs?: number,
): Promise<void> {
  await post(ctx, '/video-event', {
    token,
    event,
    device_id: ctx.deviceId,
    position_ms: positionMs ?? null,
  });
}

/**
 * De 1 a 10 temas de até 60 letras, sem repetidos. Um texto maior do que isso
 * é uma frase, não um tema: fica de fora em vez de ser cortado.
 */
export function temasLimpos(temas: readonly unknown[]): string[] {
  const limpos: string[] = [];
  for (const tema of temas ?? []) {
    if (typeof tema !== 'string') continue;
    const t = tema.trim();
    if (t === '' || t.length > 60 || limpos.includes(t)) continue;
    limpos.push(t);
    if (limpos.length === 10) break;
  }
  return limpos;
}

/**
 * Manda um sinal de interesse para `ctx.url` (por omissão, `{baseUrl}/interesses` do proxy).
 * Fire-and-forget: não devolve nada, não espera pela resposta, não escreve na
 * consola e nunca lança — um sinal perdido não pode partir o ecrã.
 */
export function registarInteresse(
  ctx: { url: string; token?: string | null },
  tipo: TipoDeInteresse,
  temas: readonly string[],
): void {
  try {
    const limpos = temasLimpos(temas);
    if (limpos.length === 0) return;
    void fetch(ctx.url, {
      method: 'POST',
      headers: {
        ...(ctx.token ? { Authorization: `Bearer ${ctx.token}` } : null),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tipo, temas: limpos }),
    }).catch(() => undefined);
  } catch {
    // silêncio
  }
}

export { AdsApiError };
