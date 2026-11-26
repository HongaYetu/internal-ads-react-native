import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useAdsContext } from '../context/AdsProvider';
import { useAd } from '../hooks/useAd';
import type { AdServeRequest, NativeAdData, NativeAdHelpers } from '../types';
import { ETIQUETA_PATROCINADO } from '../utils/nativo';
import { toNativeAdData } from '../utils/toNativeAdData';
import { AdView } from './AdView';
import {
  CartaoAnuncioNativo,
  type CoresCartaoNativo,
  type FormaCartaoNativo,
} from './CartaoAnuncioNativo';

export type AdNativeSlotProps = AdServeRequest & {
  /**
   * Renderiza o card nativo com os dados normalizados. O consumer deve
   * envolver o card num `<Pressable onPress={helpers.onPress}>` (ou
   * equivalente) — o SDK injecta o tracking de clique aqui.
   *
   * **Opcional desde a 0.9.0.** Sem ele sai o cartão por omissão
   * (`<CartaoAnuncioNativo>`), que já traz a etiqueta «Patrocinado», o
   * logótipo com o anunciante, a fotografia em `cover` e o botão.
   */
  renderCard?: (data: NativeAdData, helpers: NativeAdHelpers) => React.ReactNode;
  /** A forma do cartão por omissão. Só vale sem `renderCard`. Por omissão `destaque`. */
  forma?: FormaCartaoNativo;
  /** As cores do tema da app para o cartão por omissão. Só vale sem `renderCard`. */
  cores?: CoresCartaoNativo;
  /** A letra da app para o cartão por omissão. */
  fontFamily?: string;
  /**
   * A etiqueta sobreposta ao canto do cartão próprio («Patrocinado» nos
   * anúncios por peças, «Publicidade» nos outros). Põe `false` quando o teu
   * `renderCard` já escreve «Patrocinado» — a etiqueta é obrigatória, quem a
   * desliga aqui desenha-a no cartão. Por omissão `true`.
   */
  etiqueta?: boolean;
  /** Lazy mount (default true). */
  lazy?: boolean;
  /** Estilo do container exterior. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Default 1000ms (IAB MRC). */
  impressionDelayMs?: number;
  /**
   * Disparado quando o `/serve` termina sem anúncio elegível (no-fill).
   * Útil para o consumer remover dinamicamente a célula da grelha em vez de
   * mostrar espaço em branco quando o slot está dentro de um wrapper com
   * dimensão fixa.
   */
  onNoFill?: () => void;
};

/**
 * Anúncio nativo (RN) — desenhado por peças, com os componentes da app.
 *
 * O servidor manda as peças (título, descrição, botão, fotografia sem texto,
 * logótipo, anunciante, cor da marca) e o espaço desenha-as: com o `renderCard`
 * da app, ou com o cartão por omissão. O SDK trata: 1 fetch `/serve` (com
 * `aceita_nativo`), tracking de impressão (≥1s mounted), click via proxy GET
 * nativo (`Linking.openURL` em modo proxy) e a etiqueta **«Patrocinado»**.
 *
 * Um anúncio sem peças (`nativo` a `null`) sai como saía: com `renderCard`, os
 * textos do asset e a imagem pronta; sem ele, a imagem pronta com o rótulo.
 */
export function AdNativeSlot(props: AdNativeSlotProps) {
  const {
    renderCard,
    forma,
    cores,
    fontFamily,
    etiqueta = true,
    lazy = true,
    containerStyle,
    impressionDelayMs,
    onNoFill,
    ...req
  } = props;

  const [visible, setVisible] = useState(!lazy);

  // Quando o consumer passa `formatos`, reservamos espaço com aspect-ratio do
  // primeiro formato para o `onLayout` poder reportar dimensões > 0 e fazer
  // o lazy mount disparar. Sem isto o slot ficaria preso em loading state
  // dentro de containers sem altura intrínseca.
  const primario = (req as AdServeRequest).formatos?.[0] ?? null;
  const intrinsicStyle = primario
    ? {
        width: '100%' as const,
        maxWidth: primario.largura,
        aspectRatio: primario.largura / primario.altura,
      }
    : null;

  const handleLayout = (e: LayoutChangeEvent) => {
    if (visible) return;
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setVisible(true);
  };

  if (!visible) {
    return <View onLayout={handleLayout} style={[intrinsicStyle, containerStyle]} />;
  }

  return (
    <NativeAdInner
      req={req}
      renderCard={renderCard}
      forma={forma}
      cores={cores}
      fontFamily={fontFamily}
      etiqueta={etiqueta}
      containerStyle={containerStyle}
      impressionDelayMs={impressionDelayMs}
      onNoFill={onNoFill}
    />
  );
}

function NativeAdInner({
  req,
  renderCard,
  forma,
  cores,
  fontFamily,
  etiqueta,
  containerStyle,
  impressionDelayMs,
  onNoFill,
}: {
  req: AdServeRequest;
  renderCard?: (data: NativeAdData, helpers: NativeAdHelpers) => React.ReactNode;
  forma?: FormaCartaoNativo;
  cores?: CoresCartaoNativo;
  fontFamily?: string;
  etiqueta?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  impressionDelayMs?: number;
  onNoFill?: () => void;
}) {
  const { baseUrl, mode, aceitaNativo: aceitaNaApp } = useAdsContext();
  // O espaço nativo sabe desenhar por peças: di-lo ao servidor, a não ser que
  // o ecrã (ou a app inteira) o desligue.
  const pedido: AdServeRequest = { ...req, aceitaNativo: req.aceitaNativo ?? aceitaNaApp };
  const state = useAd(pedido);
  const { anuncio, tokens, loading, markImpression, markClick } = state;
  const [mounted, setMounted] = useState(false);
  const impressionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noFillFiredRef = useRef(false);

  useEffect(() => {
    if (loading || noFillFiredRef.current) return;
    if (!anuncio && onNoFill) {
      noFillFiredRef.current = true;
      onNoFill();
    }
  }, [loading, anuncio, onNoFill]);

  const handleLayout = (e: LayoutChangeEvent) => {
    if (mounted) return;
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setMounted(true);
  };

  useEffect(() => {
    if (!anuncio || !mounted) return;
    const delay = impressionDelayMs ?? 1000;
    impressionTimer.current = setTimeout(() => {
      markImpression();
    }, delay);
    return () => {
      if (impressionTimer.current) {
        clearTimeout(impressionTimer.current);
        impressionTimer.current = null;
      }
    };
  }, [anuncio?.id, mounted, impressionDelayMs, markImpression]);

  const useProxyClick = mode === 'proxy' && !!tokens?.click;
  const clickHref = useMemo(() => {
    if (!useProxyClick) return null;
    return `${baseUrl.replace(/\/+$/, '')}/click/${encodeURIComponent(tokens!.click)}`;
  }, [useProxyClick, baseUrl, tokens?.click]);

  if (!anuncio) {
    return null;
  }

  const data = toNativeAdData(anuncio);

  // Cartão por omissão e um anúncio sem peças: a imagem pronta com o rótulo,
  // como um `<AdSlot>` (que trata da sua própria impressão e do clique).
  if (!renderCard && !data?.porPecas) {
    if (!anuncio.assets?.length) return null;
    return (
      <View style={containerStyle}>
        <AdView {...pedido} prefetched={state} impressionDelayMs={impressionDelayMs} />
      </View>
    );
  }

  if (!data) {
    return null;
  }

  const handlePress = async () => {
    if (clickHref) {
      try {
        const canOpen = await Linking.canOpenURL(clickHref).catch(() => false);
        if (canOpen) {
          await Linking.openURL(clickHref);
          return;
        }
      } catch {
        // fallback abaixo
      }
    }
    await markClick();
  };

  const helpers: NativeAdHelpers = {
    clickHref,
    onPress: handlePress,
  };

  if (!renderCard) {
    return (
      <View onLayout={handleLayout} style={containerStyle}>
        <CartaoAnuncioNativo dados={data} helpers={helpers} forma={forma} cores={cores} fontFamily={fontFamily} />
      </View>
    );
  }

  return (
    <View onLayout={handleLayout} style={[styles.wrap, containerStyle]}>
      {renderCard(data, helpers)}
      {etiqueta !== false ? (
        <View style={styles.adLabelWrap} pointerEvents="none">
          <Text style={styles.adLabelText}>{data.porPecas ? ETIQUETA_PATROCINADO : 'Publicidade'}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  adLabelWrap: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 3,
    zIndex: 5,
  },
  adLabelText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
