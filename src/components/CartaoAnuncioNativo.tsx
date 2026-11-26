import React, { useEffect, useState } from 'react';
import {
  Image,
  PixelRatio,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { NativeAdData, NativeAdHelpers } from '../types';
import {
  ETIQUETA_PATROCINADO,
  marcaTemContraste,
  rgbDeHex,
  textoClaroSobre,
  urlDaImagemPara,
} from '../utils/nativo';

/** As duas formas do cartão por omissão. */
export type FormaCartaoNativo =
  /** A fotografia em cima, a toda a largura, e o texto por baixo. */
  | 'destaque'
  /** Uma linha de lista: a fotografia pequena à esquerda e o texto ao lado. */
  | 'linha';

/**
 * As cores do cartão. Em React Native nada se herda da superfície por baixo,
 * por isso a app diz as do seu tema; as que faltarem saem de uma paleta neutra,
 * clara ou escura conforme o sistema (`useColorScheme`).
 *
 * `superficie` e `primaria` têm de ser `#RGB` ou `#RRGGBB` para o contraste da
 * cor da marca se poder medir.
 */
export type CoresCartaoNativo = {
  superficie?: string;
  contorno?: string;
  texto?: string;
  textoSecundario?: string;
  /** A cor do botão quando a marca não tem cor ou não tem contraste. */
  primaria?: string;
  sobrePrimaria?: string;
};

export type CartaoAnuncioNativoProps = {
  dados: NativeAdData;
  helpers: NativeAdHelpers;
  forma?: FormaCartaoNativo;
  cores?: CoresCartaoNativo;
  /** Os cantos do cartão. Por omissão 12. */
  raio?: number;
  /** Largura máxima do cartão. Por omissão 520 (um tablet não o estica); `null` ocupa a coluna toda. */
  larguraMaxima?: number | null;
  /** A letra da app, aplicada a todos os textos do cartão. */
  fontFamily?: string;
  style?: StyleProp<ViewStyle>;
};

const CLARO: Required<CoresCartaoNativo> = {
  superficie: '#FFFFFF',
  contorno: '#E5E7EB',
  texto: '#111827',
  textoSecundario: '#6B7280',
  primaria: '#111827',
  sobrePrimaria: '#FFFFFF',
};

const ESCURO: Required<CoresCartaoNativo> = {
  superficie: '#18181B',
  contorno: '#3F3F46',
  texto: '#F4F4F5',
  textoSecundario: '#A1A1AA',
  primaria: '#F4F4F5',
  sobrePrimaria: '#18181B',
};

/** Uma fotografia mais alta do que 4:3 é recortada: o cartão é de lista, não um cartaz. */
const RACIO_FOTO_MINIMO = 4 / 3;
const RACIO_BANNER = 1.91;
const LADO_DA_MINIATURA = 72;

/**
 * O cartão nativo por omissão — para os espaços que não têm um cartão próprio.
 *
 * Cumpre as regras de desenho dos anúncios por peças: plano, sem gradientes,
 * sombras nem animações; a etiqueta «Patrocinado» sempre à vista; o anunciante
 * ao lado do logótipo; a fotografia recortada à caixa (`cover`), na variante
 * mais pequena que chegue; o botão com o `cta`. Sem fotografia fica o logótipo,
 * o título, a descrição e o botão sobre a cor de superfície.
 *
 * O cartão inteiro é o alvo do toque.
 */
export function CartaoAnuncioNativo(props: CartaoAnuncioNativoProps) {
  const { dados, helpers, forma = 'destaque', raio = 12, larguraMaxima = 520, fontFamily, style } = props;

  const esquema = useColorScheme();
  const cores = { ...(esquema === 'dark' ? ESCURO : CLARO), ...props.cores };

  const [largura, setLargura] = useState(0);
  const [fotoFalhou, setFotoFalhou] = useState(false);
  const [logoFalhou, setLogoFalhou] = useState(false);

  useEffect(() => {
    setFotoFalhou(false);
    setLogoFalhou(false);
  }, [dados.imageUrl, dados.logoUrl]);

  const emLinha = forma === 'linha';
  const temFoto = !!dados.imageUrl && !fotoFalhou;

  const aoMedir = (e: LayoutChangeEvent) => {
    const nova = Math.round(e.nativeEvent.layout.width);
    if (nova > 0 && nova !== largura) setLargura(nova);
  };

  // A variante mais pequena que chegue para a caixa, em píxeis físicos.
  const larguraDaFoto = emLinha ? LADO_DA_MINIATURA : largura;
  const enderecoDaFoto =
    temFoto && larguraDaFoto > 0
      ? dados.imagem
        ? urlDaImagemPara(dados.imagem, Math.ceil(larguraDaFoto * PixelRatio.get()))
        : dados.imageUrl
      : null;

  const racio =
    dados.imageLargura && dados.imageAltura
      ? Math.min(Math.max(dados.imageLargura / dados.imageAltura, RACIO_FOTO_MINIMO), RACIO_BANNER)
      : RACIO_BANNER;

  const superficie = rgbDeHex(cores.superficie);
  const marca = rgbDeHex(dados.corMarca);
  const usaMarca = !!marca && !!superficie && marcaTemContraste(marca, superficie);
  const fundoDoBotao = usaMarca ? (dados.corMarca as string) : cores.primaria;
  const sobreBotao = usaMarca ? (textoClaroSobre(marca!) ? '#FFFFFF' : '#000000') : cores.sobrePrimaria;

  const letra: TextStyle | null = fontFamily ? { fontFamily } : null;

  const cabecalho = (
    <View style={estilos.cabecalho}>
      {dados.anunciante ? (
        <View style={estilos.anunciante}>
          {dados.logoUrl && !logoFalhou ? (
            <Image
              source={{ uri: dados.logoUrl }}
              style={estilos.logo}
              resizeMode="cover"
              onError={() => setLogoFalhou(true)}
            />
          ) : null}
          <Text numberOfLines={1} style={[estilos.nome, letra, { color: cores.textoSecundario }]}>
            {dados.anunciante}
          </Text>
        </View>
      ) : (
        <View />
      )}
      <Text numberOfLines={1} style={[estilos.etiqueta, letra, { color: cores.textoSecundario }]}>
        {ETIQUETA_PATROCINADO}
      </Text>
    </View>
  );

  const textos = (
    <>
      <Text numberOfLines={2} style={[estilos.titulo, letra, { color: cores.texto }]}>
        {dados.headline}
      </Text>
      {dados.descricao ? (
        <Text numberOfLines={emLinha ? 1 : 2} style={[estilos.descricao, letra, { color: cores.textoSecundario }]}>
          {dados.descricao}
        </Text>
      ) : null}
      {dados.cta ? (
        <View style={[estilos.botao, { backgroundColor: fundoDoBotao }]}>
          <Text numberOfLines={1} style={[estilos.textoDoBotao, letra, { color: sobreBotao }]}>
            {dados.cta}
          </Text>
        </View>
      ) : null}
    </>
  );

  const rotulo = dados.anunciante
    ? `${ETIQUETA_PATROCINADO}: ${dados.headline} — ${dados.anunciante}`
    : `${ETIQUETA_PATROCINADO}: ${dados.headline}`;

  return (
    <Pressable
      onPress={() => void helpers.onPress()}
      onLayout={aoMedir}
      accessibilityRole="link"
      accessibilityLabel={rotulo}
      style={[
        estilos.cartao,
        { backgroundColor: cores.superficie, borderColor: cores.contorno, borderRadius: raio },
        larguraMaxima ? { maxWidth: larguraMaxima } : null,
        emLinha ? estilos.emLinha : null,
        style,
      ]}
    >
      {emLinha ? (
        <>
          {temFoto ? (
            <View style={[estilos.miniatura, { backgroundColor: cores.contorno }]}>
              {enderecoDaFoto ? (
                <Image
                  source={{ uri: enderecoDaFoto }}
                  style={estilos.foto}
                  resizeMode="cover"
                  onError={() => setFotoFalhou(true)}
                />
              ) : null}
            </View>
          ) : null}
          <View style={estilos.coluna}>
            {cabecalho}
            {textos}
          </View>
        </>
      ) : (
        <>
          {temFoto ? (
            <View style={[estilos.caixaDaFoto, { aspectRatio: racio, backgroundColor: cores.contorno }]}>
              {enderecoDaFoto ? (
                <Image
                  source={{ uri: enderecoDaFoto }}
                  style={estilos.foto}
                  resizeMode="cover"
                  onError={() => setFotoFalhou(true)}
                />
              ) : null}
            </View>
          ) : null}
          <View style={[estilos.coluna, estilos.comMargem]}>
            {cabecalho}
            {textos}
          </View>
        </>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    width: '100%',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  emLinha: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
  },
  caixaDaFoto: {
    width: '100%',
  },
  miniatura: {
    width: LADO_DA_MINIATURA,
    height: LADO_DA_MINIATURA,
    borderRadius: 8,
    overflow: 'hidden',
  },
  foto: {
    width: '100%',
    height: '100%',
  },
  coluna: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 6,
  },
  comMargem: {
    flex: 0,
    padding: 12,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    gap: 8,
  },
  anunciante: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 6,
  },
  logo: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  nome: {
    flexShrink: 1,
    fontSize: 12,
  },
  etiqueta: {
    fontSize: 11,
  },
  titulo: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  descricao: {
    fontSize: 13,
    lineHeight: 18,
  },
  botao: {
    marginTop: 2,
    maxWidth: '100%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoDoBotao: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
