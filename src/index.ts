// Provider
export { AdsProvider, type AdsProviderProps } from './context/AdsProvider';

// Hooks
export { useAd, type UseAdState } from './hooks/useAd';
export { useDeviceId } from './hooks/useDeviceId';
export { useAdInterstitial, type UseAdInterstitialResult } from './hooks/useAdInterstitial';
export { useRegistarInteresse } from './hooks/useRegistarInteresse';

// Components
export { AdView, type AdViewProps } from './components/AdView';
export { AdSlot, type AdSlotProps } from './components/AdSlot';
export { AdNativeSlot, type AdNativeSlotProps } from './components/AdNativeSlot';
export { AdInterstitial, type AdInterstitialProps } from './components/AdInterstitial';
export {
  CartaoAnuncioNativo,
  type CartaoAnuncioNativoProps,
  type CoresCartaoNativo,
  type FormaCartaoNativo,
} from './components/CartaoAnuncioNativo';

// Utilities
export { toNativeAdData } from './utils/toNativeAdData';
export {
  ETIQUETA_PATROCINADO,
  lerNativo,
  urlDaImagemPara,
  rgbDeHex,
  contrasteEntre,
  marcaTemContraste,
  textoClaroSobre,
} from './utils/nativo';

// Types
export type {
  AdAsset,
  AdAssetQuality,
  AdAssetStatus,
  Anuncio,
  AdNativo,
  AdNativoCta,
  AdNativoImagem,
  AdNativoVariante,
  AdTokens,
  AdServeRequest,
  AdServeResponse,
  AdsConfig,
  AdsMode,
  NativeAdData,
  NativeAdHelpers,
  VideoEvent,
  PoliticaInterstitial,
  TipoDeInteresse,
} from './types';

// API (low-level — para casos avançados)
export * as adsApi from './api/client';
