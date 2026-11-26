import { useCallback } from 'react';
import { useAdsContext } from '../context/AdsProvider';
import * as api from '../api/client';
import type { TipoDeInteresse } from '../types';

/**
 * Devolve `registarInteresse(tipo, temas)`: manda um sinal de interesse
 * (uma pesquisa, um item visto, uma compra) para o perfil de temas da conta
 * Honga Yetu de quem está autenticado, pelo proxy do backend.
 *
 * - Fire-and-forget: não devolve nada, não espera pela resposta e não mostra
 *   erros. Não o repitas se falhar.
 * - `temas`: de 1 a 10 textos de até 60 letras, **já limpos** (categoria, tipo
 *   de produto) — nunca a frase que a pessoa escreveu, nem temas sensíveis.
 * - Só funciona em `mode: 'proxy'` (precisa do `hongayetu/internal-ads-proxy`
 *   ≥ 0.13.0, que junta a conta do lado do servidor). Em `direct` não faz nada.
 * - Segue para `{baseUrl}/interesses`, ou para o `interessesUrl` do `AdsProvider`.
 * - O `/serve` e o clique num anúncio já alimentam o perfil sozinhos: isto é
 *   só para os sinais explícitos.
 */
export function useRegistarInteresse(): (tipo: TipoDeInteresse, temas: readonly string[]) => void {
  const { interessesUrl, token, mode } = useAdsContext();

  return useCallback(
    (tipo: TipoDeInteresse, temas: readonly string[]) => {
      if (mode !== 'proxy') return;
      api.registarInteresse({ url: interessesUrl, token }, tipo, temas);
    },
    [interessesUrl, token, mode],
  );
}
