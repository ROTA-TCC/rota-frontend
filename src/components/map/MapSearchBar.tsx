import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { getMapSport } from '@/constants/mapSports';
import { useMapColors, type MapPalette } from '@/constants/mapTheme';
import {
  searchPlaces,
  type SearchPlacesParams,
} from '@/services/api/poiService';
import type { PlaceSuggestion } from '@/types/poi';
import { SportFilterSheet } from './SportFilterSheet';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';

interface MapSearchBarProps {
  /** Abre a lista de rotas salvas. */
  onSavedPress?: () => void;
  /** Centro atual do mapa: usado para priorizar locais próximos. */
  center?: [number, number];
  /** Chamado quando o usuário escolhe um local nos resultados. */
  onPlaceSelect?: (place: PlaceSuggestion) => void;
  /** Esporte escolhido no filtro (controlado pela tela do mapa). */
  activeSport: string;
  /** Troca o esporte escolhido. */
  onSportChange: (sportId: string) => void;
}

const DEBOUNCE_MS = 350;
const MIN_QUERY_LENGTH = 2;

export const MapSearchBar = ({
  onSavedPress,
  center,
  onPlaceSelect,
  activeSport,
  onSportChange,
}: MapSearchBarProps) => {
  const t = useT();
  const colors = useMapColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [sportSheetVisible, setSportSheetVisible] = useState(false);
  const activeSportOption = getMapSport(activeSport);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [resultsVisible, setResultsVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const centerLat = center?.[0];
  const centerLon = center?.[1];
  const trimmedQuery = query.trim();

  // Busca com debounce: cada tecla cancela o timer e invalida respostas antigas.
  useEffect(() => {
    if (trimmedQuery.length < MIN_QUERY_LENGTH) {
      requestIdRef.current += 1;
      setResults([]);
      setHasSearched(false);
      setLoading(false);
      setError(null);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setHasSearched(false);
    setError(null);

    const timer = setTimeout(() => {
      setLoading(true);

      const params: SearchPlacesParams = {
        query: trimmedQuery,
        ...(centerLat != null ? { lat: centerLat } : {}),
        ...(centerLon != null ? { lon: centerLon } : {}),
      };

      searchPlaces(params)
        .then((places) => {
          if (requestIdRef.current !== requestId) return;
          setResults(places);
          setHasSearched(true);
        })
        .catch(() => {
          if (requestIdRef.current !== requestId) return;
          setResults([]);
          setError('Não foi possível procurar locais agora.');
          setHasSearched(true);
        })
        .finally(() => {
          if (requestIdRef.current === requestId) setLoading(false);
        });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [centerLat, centerLon, trimmedQuery]);

  const handleChangeQuery = (text: string) => {
    setQuery(text);
    setResultsVisible(true);
  };

  const handleClear = () => {
    requestIdRef.current += 1;
    setQuery('');
    setResults([]);
    setResultsVisible(false);
    setLoading(false);
    setHasSearched(false);
    setError(null);
  };

  const handleSelectPlace = (place: PlaceSuggestion) => {
    setQuery(place.name);
    setResults([]);
    setResultsVisible(false);
    Keyboard.dismiss();
    onPlaceSelect?.(place);
  };

  const toggleSportSheet = () => {
    setSportSheetVisible((current) => !current);
    setResultsVisible(false);
    Keyboard.dismiss();
  };

  const showResultsPanel =
    resultsVisible &&
    trimmedQuery.length >= MIN_QUERY_LENGTH &&
    (loading || hasSearched);

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TouchableOpacity
          style={styles.brandSection}
          onPress={toggleSportSheet}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={t("Escolher esporte")}
        >
          <MaterialCommunityIcons
            name={activeSportOption.icon}
            size={19}
            color={colors.accent}
          />
          <Ionicons
            name={sportSheetVisible ? 'chevron-up' : 'chevron-down'}
            size={11}
            color={colors.textPrimary}
          />
        </TouchableOpacity>

        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={handleChangeQuery}
          placeholder={t("Procurar locais")}
          placeholderTextColor={colors.textSecondary}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          onFocus={() => {
            setSportSheetVisible(false);
            if (trimmedQuery.length >= MIN_QUERY_LENGTH) setResultsVisible(true);
          }}
          onSubmitEditing={() => Keyboard.dismiss()}
          accessibilityLabel={t("Procurar locais no mapa")}
        />

        {loading ? (
          <ActivityIndicator size="small" color={colors.accent} />
        ) : query.length > 0 ? (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={handleClear}
            activeOpacity={0.7}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("Limpar busca")}
          >
            <Ionicons
              name="close-circle"
              size={18}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={styles.savedBtn}
          activeOpacity={0.7}
          onPress={() => {
            setResultsVisible(false);
            Keyboard.dismiss();
            onSavedPress?.();
          }}
          accessibilityRole="button"
          accessibilityLabel={t("Ver rotas salvas")}
        >
          <Ionicons name="bookmark-outline" size={16} color={colors.textPrimary} />
          <Text style={styles.savedText}><T k="Salvo" /></Text>
        </TouchableOpacity>
      </View>

      {showResultsPanel ? (
        <View style={styles.results}>
          {loading ? (
            <View style={styles.resultInfoRow}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={styles.resultInfoText}><T k="Procurando locais..." /></Text>
            </View>
          ) : error ? (
            <View style={styles.resultInfoRow}>
              <Ionicons
                name="alert-circle-outline"
                size={15}
                color={colors.warning}
              />
              <Text style={styles.resultInfoText}>{error}</Text>
            </View>
          ) : results.length === 0 ? (
            <View style={styles.resultInfoRow}>
              <Ionicons
                name="search-outline"
                size={15}
                color={colors.textSecondary}
              />
              <Text style={styles.resultInfoText}>
                <T k="Nenhum local encontrado." />
              </Text>
            </View>
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.resultsScroll}
            >
              {results.map((place, index) => (
                <TouchableOpacity
                  key={place.id}
                  style={[
                    styles.resultItem,
                    index < results.length - 1 && styles.resultItemDivider,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => handleSelectPlace(place)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ir para ${place.name}`}
                >
                  <View style={styles.resultIcon}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={colors.accent}
                    />
                  </View>
                  <View style={styles.resultTextWrapper}>
                    <Text style={styles.resultName} numberOfLines={1}>
                      {place.name}
                    </Text>
                    {place.address ? (
                      <Text style={styles.resultAddress} numberOfLines={2}>
                        {place.address}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      ) : null}

      {sportSheetVisible && (
        <SportFilterSheet
          activeSport={activeSport}
          onSelect={onSportChange}
          onClose={() => setSportSheetVisible(false)}
        />
      )}
    </View>
  );
};

const createStyles = (colors: MapPalette) =>
  StyleSheet.create({
    container: {
      zIndex: 20,
    },
    searchBar: {
      backgroundColor: colors.surface,
      height: 52,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: colors.border,
      elevation: 5,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
    },
    brandSection: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingRight: 14,
      borderRightWidth: 1.5,
      borderRightColor: colors.border,
      marginRight: 14,
    },
    searchInput: {
      flex: 1,
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '600',
      paddingVertical: 0,
      marginRight: 8,
    },
    clearBtn: {
      marginRight: 10,
    },
    savedBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    savedText: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    results: {
      position: 'absolute',
      top: 58,
      left: 0,
      right: 0,
      backgroundColor: colors.surfaceStrong,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 6,
      paddingVertical: 4,
      zIndex: 30,
      elevation: 12,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 12,
    },
    resultsScroll: {
      maxHeight: 260,
    },
    resultItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 11,
      paddingHorizontal: 8,
      gap: 10,
    },
    resultItemDivider: {
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    resultIcon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    resultTextWrapper: {
      flex: 1,
    },
    resultName: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    resultAddress: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '500',
      marginTop: 2,
    },
    resultInfoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 14,
      paddingHorizontal: 10,
    },
    resultInfoText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
      flex: 1,
    },
  });
