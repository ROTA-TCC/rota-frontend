import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors } from '@/constants/palette';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { GoogleMap } from '@/components/map/GoogleMap';
import { getSetting } from '@/services/api/settingsService';
import { PRIVACY_SETTING_DEFAULTS, PRIVACY_SETTING_KEYS } from '@/services/privacySettings';
import { MapSearchBar } from '@/components/map/MapSearchBar';
import {
  MapFilterCarousel,
  type MapFilterChip,
} from '@/components/map/MapFilterCarousel';
import { MapFab } from '@/components/map/MapFab';
import {
  MapRouteCarousel,
  type MapRouteCard,
} from '@/components/map/MapRouteCarousel';
import {
  MAP_MODE_OPTIONS,
  MapBottomSheet,
  type MapSheetOption,
} from '@/components/map/MapBottomSheet';
import { SavedRoutesSheet } from '@/components/map/SavedRoutesSheet';
import { MapLayersSheet } from '@/components/map/layers/MapLayersSheet';
import { RouteBuilderLayer } from '@/components/map/RouteBuilderLayer';
import { getMapSport, type MapSportId } from '@/constants/mapSports';
import { useNearbyPois } from '@/hooks/useNearbyPois';
import { usePoiRoute } from '@/hooks/usePoiRoute';
import { useRouteElevations } from '@/hooks/useRouteElevations';
import { usePlannedRoute } from '@/providers/PlannedRouteProvider';
import { useTheme } from '@/providers/ThemeProvider';
import type { PlaceSuggestion } from '@/types/poi';
import { formatRouteDistance } from '@/utils/routeDrawing';
import { poiCategoryLabel } from '@/utils/poi';
import { getSaoPauloStreetPlaceholder } from '@/utils/saoPauloImages';
import {
  ALL_FILTER_OPTION,
  EMPTY_ROUTE_FILTER_SELECTION,
  MAP_FILTER_LABELS,
  ROUTE_FILTER_OPTIONS,
  countRoutesForOption,
  findFilterOption,
  hasActiveRouteFilters,
  matchesRouteFilters,
  type MapFilterId,
  type MapRouteMode,
  type RouteFilterSelection,
} from '@/utils/mapFilters';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';
import { useFeedback } from '@/providers/FeedbackProvider';

const MAP_CENTER: [number, number] = [-23.55052, -46.633308];
const POI_RADIUS_METERS = 1500;
const MAX_POI_CARDS = 10;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 54;
const TOP_SCRIM_HEIGHT = STATUS_BAR_HEIGHT + 150;

export default function MapaScreen() {
  const t = useT();
  const { toast, confirm } = useFeedback();
  const { isDark } = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(isDark), [isDark]);
  const [layersVisible, setLayersVisible] = useState(false);
  const [savedRoutesVisible, setSavedRoutesVisible] = useState(false);
  const [openFilter, setOpenFilter] = useState<MapFilterId | null>(null);
  const [mapMode, setMapMode] = useState<MapRouteMode>('rotas');
  const [selection, setSelection] = useState<RouteFilterSelection>(
    EMPTY_ROUTE_FILTER_SELECTION
  );
  // Posição real do usuário (null até a localização ser obtida).
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null
  );
  // Lugar escolhido na busca: quando existe, o mapa navega até ele.
  const [placeCenter, setPlaceCenter] = useState<[number, number] | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);
  // Esporte escolhido no topo do mapa: filtra os POIs e define o tipo da
  // atividade que será iniciada.
  const [activeSport, setActiveSport] = useState<MapSportId>('corrida');
  const activeSportOption = getMapSport(activeSport);
  const sportCategoriesRef = useRef(activeSportOption.categories);

  useEffect(() => {
    sportCategoriesRef.current = activeSportOption.categories;
  }, [activeSportOption]);
  // Origem das rotas: de onde o usuário está.
  const routeOrigin = useMemo<[number, number]>(
    () => userLocation ?? MAP_CENTER,
    [userLocation]
  );
  // Centro exibido: lugar buscado > localização do usuário > centro padrão.
  const mapCenter = useMemo<[number, number]>(
    () => placeCenter ?? routeOrigin,
    [placeCenter, routeOrigin]
  );

  const {
    mode,
    isBuilderActive,
    isDrawing,
    draftPoints,
    reviewRoute,
    savedRoutes,
    setActiveRoute,
    beginCreate,
    addDraftPoint,
    dismissBuilder,
  } = usePlannedRoute();

  // Pontos de interesse reais (OSM via backend) e rota sugerida até eles.
  const nearbyPois = useNearbyPois();
  const { search: searchNearbyPois } = nearbyPois;
  const poiRoute = usePoiRoute();
  const { clear: clearPoiRoute } = poiRoute;

  // Pede permissão, pega a posição real e recentraliza o mapa nela.
  // Também atualiza os pontos de interesse ao redor do usuário.
  const handleLocateUser = useCallback(
    async (options?: {
      silent?: boolean;
      accuracy?: Location.Accuracy;
    }): Promise<[number, number] | null> => {
      try {
        let locationAllowed: boolean = PRIVACY_SETTING_DEFAULTS[PRIVACY_SETTING_KEYS.location];
        try {
          const remote = await getSetting(PRIVACY_SETTING_KEYS.location);
          if (remote.found && typeof remote.value === 'boolean') {
            locationAllowed = remote.value;
          }
        } catch {
          // Offline mantém o comportamento padrão.
        }

        if (!locationAllowed) {
          if (!options?.silent) {
            toast.warning(
              'Ative “Dados de localização” em Configurações → Privacidade para usar sua posição.',
              'Localização desativada'
            );
          }
          return null;
        }

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (!options?.silent) {
            const openSettings = await confirm({
              title: 'Permissão negada',
              message: 'Permita a localização para centralizar o mapa na sua posição.',
              confirmLabel: 'Abrir ajustes',
              cancelLabel: 'Cancelar',
              variant: 'warning',
            });
            if (openSettings) {
              await Linking.openSettings().catch(() => undefined);
            }
          }
          return null;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: options?.accuracy ?? Location.Accuracy.High,
        });
        const position: [number, number] = [
          location.coords.latitude,
          location.coords.longitude,
        ];

        clearPoiRoute();
        setPlaceCenter(null);
        setUserLocation(position);
        setRecenterKey((key) => key + 1);
        void searchNearbyPois({
          lat: position[0],
          lon: position[1],
          radiusM: POI_RADIUS_METERS,
          limit: 30,
          categories: sportCategoriesRef.current,
        });

        return position;
      } catch {
        if (!options?.silent) {
          toast.error('Não foi possível obter sua localização.', 'Erro');
        }
        return null;
      }
    },
    [clearPoiRoute, confirm, searchNearbyPois, toast]
  );

  // Troca o esporte: refaz a busca de POIs com as categorias do esporte e
  // limpa a rota ativa (ela pode não fazer mais sentido).
  const handleSportChange = useCallback(
    (sportId: string) => {
      const sport = getMapSport(sportId);
      setActiveSport(sport.id);
      clearPoiRoute();
      void searchNearbyPois({
        lat: mapCenter[0],
        lon: mapCenter[1],
        radiusM: POI_RADIUS_METERS,
        limit: 30,
        categories: sport.categories,
      });
    },
    [clearPoiRoute, mapCenter, searchNearbyPois]
  );

  // O mapa já abre no local do usuário. Sem permissão/posição, mantém o
  // centro padrão e busca os pontos de interesse por lá.
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const position = await handleLocateUser({
        silent: true,
        accuracy: Location.Accuracy.Balanced,
      });
      if (cancelled || position) return;

      void searchNearbyPois({
        lat: MAP_CENTER[0],
        lon: MAP_CENTER[1],
        radiusM: POI_RADIUS_METERS,
        limit: 30,
        categories: sportCategoriesRef.current,
      });
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [handleLocateUser, searchNearbyPois]);

  // Ao entrar no construtor de rotas, a prévia de POI sai do mapa.
  useEffect(() => {
    if (isBuilderActive) clearPoiRoute();
  }, [clearPoiRoute, isBuilderActive]);

  const poiMarkers = useMemo(
    () =>
      nearbyPois.pois.map((poi) => ({
        latitude: poi.point[0],
        longitude: poi.point[1],
        title: poi.name,
        category: String(poi.category),
      })),
    [nearbyPois.pois]
  );

  const openPoiRoute = (poiIndex: number) => {
    const poi = nearbyPois.pois[poiIndex];
    if (!poi) return;
    // Tocar num ponto de interesse traz as rotas de volta: a rota gerada
    // precisa aparecer no mapa.
    setMapMode('rotas');
    void poiRoute.generate(poi, routeOrigin);
  };

  // Escolheu um lugar na busca: centraliza o mapa e recarrega os POIs por lá.
  const handlePlaceSelect = (place: PlaceSuggestion) => {
    clearPoiRoute();
    setPlaceCenter(place.point);
    setRecenterKey((key) => key + 1);
    void searchNearbyPois({
      lat: place.point[0],
      lon: place.point[1],
      radiusM: POI_RADIUS_METERS,
      limit: 30,
    });
  };

  // Rotas p/ o card no fim do mapa (mesma UI de sempre): sugestões por POI
  // e a rota em edição.
  const carouselRoutes = useMemo<MapRouteCard[]>(() => {
    const items: MapRouteCard[] = [];

    for (const poi of nearbyPois.pois.slice(0, MAX_POI_CARDS)) {
      const generated = poiRoute.routesByPoiId[poi.id];

      items.push({
        id: `poi-${poi.id}`,
        name: poi.name,
        distanceMeters: generated?.distanceMeters ?? 0,
        estimatedDurationSeconds: generated?.estimatedDurationSeconds ?? 0,
        points: generated?.points,
        snapped: generated?.snapped,
        provider: generated?.provider,
        imageUrl: generated?.imageUrl ?? getSaoPauloStreetPlaceholder(poi.id),
        imageSource: generated?.imageSource ?? 'rota-ia',
        locationLabel: `${poiCategoryLabel(poi.category)} · ${formatRouteDistance(poi.distanceM)}`,
        badge: generated ? 'ROTA CRIADA' : 'SUGERIDA',
        specialTag: generated
          ? 'Rota pronta no mapa'
          : 'Toque para criar a rota',
        hideStats: !generated,
        loading: poiRoute.loadingPoiId === poi.id,
        poi,
      });
    }

    if (reviewRoute) {
      items.push({
        id: '__review__',
        name: 'Rota criada',
        distanceMeters: reviewRoute.distanceMeters,
        estimatedDurationSeconds: reviewRoute.estimatedDurationSeconds,
        points: reviewRoute.points,
        snapped: reviewRoute.snapped,
        provider: reviewRoute.provider,
        source: reviewRoute.provider,
        profile: reviewRoute.profile,
        imageUrl: reviewRoute.imageUrl ?? getSaoPauloStreetPlaceholder('review'),
        imageSource: reviewRoute.imageSource ?? 'rota-ia',
        badge: 'CRIADA',
        specialTag: 'Rota em edição',
      });
    }

    return items;
  }, [nearbyPois.pois, poiRoute.loadingPoiId, poiRoute.routesByPoiId, reviewRoute]);

  // Elevação real de cada card (Open-Meteo), usada nos filtros e no card.
  const routeElevations = useRouteElevations(carouselRoutes, routeOrigin);

  const visibleRoutes = useMemo(
    () =>
      carouselRoutes.filter((route) =>
        matchesRouteFilters(
          route,
          selection,
          routeElevations[route.id] ?? null
        )
      ),
    [carouselRoutes, routeElevations, selection]
  );

  const showingRoutes = mapMode === 'rotas';

  const showingReview = mode === 'review' && !!reviewRoute;
  const personalHeatmapRoute = useMemo(
    () =>
      [
        ...(reviewRoute?.points ?? []),
        ...savedRoutes.flatMap((route) => route.points),
      ].slice(0, 5_000),
    [reviewRoute, savedRoutes]
  );
  // Rotas salvas não ficam presas no mapa: só o traçado em edição é exibido.
  const plannedRoute = showingReview ? reviewRoute?.points : undefined;
  const draftRoute =
    mode === 'drawing' || mode === 'snapping' ? draftPoints : undefined;

  const highlightedRoute = showingRoutes
    ? (poiRoute.activeRoute?.points ?? plannedRoute)
    : undefined;
  const fitKey = !showingRoutes
    ? undefined
    : poiRoute.activePoiId
      ? `poi-${poiRoute.activePoiId}-${poiRoute.activeRoute?.points.length ?? 0}`
      : showingReview
        ? `review-${reviewRoute?.points.length ?? 0}`
        : undefined;

  const chips = useMemo<MapFilterChip[]>(
    () =>
      (['rotas', 'extensao', 'dificuldade', 'elevacao'] as const).map((id) => {
        let label: string = MAP_FILTER_LABELS[id];
        let active = openFilter === id;

        if (id === 'rotas') {
          // O chip Rotas fica sempre destacado: um dos dois modos está ativo.
          active = true;
          if (mapMode === 'mapa') {
            label = "Somente mapa";
          }
        } else {
          const option = findFilterOption(id, selection[id]);
          if (option) {
            label = `${MAP_FILTER_LABELS[id]} · ${option.title}`;
            active = true;
          }
        }

        return { id, label, active };
      }),
    [mapMode, openFilter, selection]
  );

  const sheetOptions = useMemo<MapSheetOption[]>(() => {
    if (!openFilter) return [];
    if (openFilter === 'rotas') return MAP_MODE_OPTIONS;

    return [ALL_FILTER_OPTION, ...ROUTE_FILTER_OPTIONS[openFilter]].map(
      (option) => {
        const count = countRoutesForOption(
          carouselRoutes,
          openFilter,
          option.id,
          routeElevations
        );

        return {
          id: option.id,
          title: option.title,
          description: `${option.description} · ${count} ${
            count === 1 ? 'rota' : 'rotas'
          }`,
          icon: option.icon,
        };
      }
    );
  }, [carouselRoutes, openFilter, routeElevations]);

  const sheetActiveId =
    openFilter === 'rotas'
      ? mapMode
      : openFilter
        ? (selection[openFilter] ?? ALL_FILTER_OPTION.id)
        : null;

  const sheetTitle =
    openFilter === 'rotas'
      ? 'Rotas no mapa'
      : openFilter
        ? `Filtrar por ${MAP_FILTER_LABELS[openFilter].toLowerCase()}`
        : '';

  const elevationLoading =
    openFilter === 'elevacao' &&
    carouselRoutes.some((route) => routeElevations[route.id] === undefined);

  const handleSheetSelect = (optionId: string) => {
    if (openFilter === 'rotas') {
      setMapMode(optionId === 'mapa' ? 'mapa' : 'rotas');
    } else if (openFilter) {
      setSelection((current) => ({
        ...current,
        [openFilter]:
          optionId === ALL_FILTER_OPTION.id ? null : optionId,
      }));
    }

    setOpenFilter(null);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <GoogleMap
        center={mapCenter}
        zoom={13}
        style={styles.map}
        pois={poiMarkers}
        onPoiPress={openPoiRoute}
        personalHeatmapRoute={personalHeatmapRoute}
        useGlobalMapSettings
        showMarker={!!userLocation && !placeCenter}
        recenterKey={recenterKey}
        drawingEnabled={isDrawing}
        onDrawPoint={addDraftPoint}
        freezeCamera={mode === 'snapping'}
        draftRoute={draftRoute}
        plannedRoute={highlightedRoute}
        showPlannedEndpoints
        fitToPlannedRoute={
          !!highlightedRoute && highlightedRoute.length > 1
        }
        fitKey={fitKey}
        fitTop={150}
        fitBottom={300}
      />

      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? [
                'rgba(18, 18, 18, 0.96)',
                'rgba(18, 18, 18, 0.7)',
                'rgba(18, 18, 18, 0)',
              ]
            : [
                'rgba(245, 245, 247, 0.96)',
                'rgba(245, 245, 247, 0.7)',
                'rgba(245, 245, 247, 0)',
              ]
        }
        locations={[0, 0.6, 1]}
        style={[styles.topScrim, { height: TOP_SCRIM_HEIGHT }]}
      />

      <View style={styles.uiLayer} pointerEvents="box-none">
        {!isBuilderActive ? (
          <View pointerEvents="box-none" style={styles.topSection}>
            <View style={styles.searchWrapper}>
              <MapSearchBar
                center={mapCenter}
                onPlaceSelect={handlePlaceSelect}
                onSavedPress={() => setSavedRoutesVisible(true)}
                activeSport={activeSport}
                onSportChange={handleSportChange}
              />
            </View>
            <View style={styles.filterWrapper}>
              <MapFilterCarousel
                chips={chips}
                onFilterPress={(filter) => setOpenFilter(filter)}
              />
            </View>
          </View>
        ) : (
          <View />
        )}

        <View pointerEvents="box-none" style={styles.bottomSection}>
          {!isBuilderActive ? (
            <>
              <MapFab
                onOpenLayers={() => setLayersVisible(true)}
                onCreateRoute={() => {
                  poiRoute.clear();
                  beginCreate();
                }}
                onLocate={handleLocateUser}
              />

              {showingRoutes ? (
                visibleRoutes.length > 0 ? (
                  <MapRouteCarousel
                    routes={visibleRoutes}
                    elevationsByRouteId={routeElevations}
                    activeRouteId={
                      poiRoute.activePoiId
                        ? `poi-${poiRoute.activePoiId}`
                        : reviewRoute
                          ? '__review__'
                          : null
                    }
                    onPressRoute={(route) => {
                      if (route.poi) {
                        void poiRoute.generate(route.poi, routeOrigin);
                      }
                    }}
                  />
                ) : carouselRoutes.length > 0 ? (
                  <View style={styles.emptyFilterRow}>
                    <Ionicons
                      name="funnel-outline"
                      size={14}
                      color={BrandColors.orange}
                    />
                    <Text style={styles.emptyFilterText} numberOfLines={2}>
                      <T k="Nenhuma rota com os filtros atuais." />
                    </Text>
                    {hasActiveRouteFilters(selection) ? (
                      <Pressable
                        onPress={() =>
                          setSelection(EMPTY_ROUTE_FILTER_SELECTION)
                        }
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={t("Limpar filtros de rotas")}
                      >
                        <Text style={styles.emptyFilterAction}><T k="Limpar" /></Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null
              ) : null}

              {nearbyPois.error || poiRoute.error ? (
                <View style={styles.infoRow}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={13}
                    color={BrandColors.orange}
                  />
                  <Text style={styles.infoText} numberOfLines={2}>
                    {poiRoute.error ?? nearbyPois.error}
                  </Text>
                  {nearbyPois.error ? (
                    <Pressable
                      onPress={() => void nearbyPois.retry()}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t("Tentar carregar os pontos de interesse novamente")}
                    >
                      <Text style={styles.infoAction}><T k="Tentar" /></Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </View>

      <RouteBuilderLayer
        allowStartRun
        startLabel={`Iniciar ${activeSportOption.activityLabel}`}
        onStartRun={() => {
          dismissBuilder();
          router.push(
            `/run/active-run?type=${activeSportOption.trackingType}`
          );
        }}
      />

      {openFilter && (
        <MapBottomSheet
          title={sheetTitle}
          options={sheetOptions}
          activeOption={sheetActiveId}
          loading={elevationLoading}
          onSelect={handleSheetSelect}
          onClose={() => setOpenFilter(null)}
        />
      )}

      <SavedRoutesSheet
        visible={savedRoutesVisible}
        onClose={() => setSavedRoutesVisible(false)}
        onPick={(route) => {
          clearPoiRoute();
          setActiveRoute(route);
          router.push(
            `/run/active-run?type=${activeSportOption.trackingType}`
          );
        }}
      />

      <MapLayersSheet
        visible={layersVisible}
        onClose={() => setLayersVisible(false)}
      />
    </View>
  );
}

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#F5F5F7',
    },
    map: {
      flex: 1,
    },
    uiLayer: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      justifyContent: 'space-between',
      paddingTop: STATUS_BAR_HEIGHT + 16,
      paddingBottom: 16,
      zIndex: 10,
    },
    topScrim: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 5,
    },
    topSection: {
      width: '100%',
    },
    bottomSection: {
      width: '100%',
    },
    searchWrapper: {
      paddingHorizontal: 16,
      zIndex: 20,
    },
    filterWrapper: {
      marginTop: 12,
      zIndex: 10,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginHorizontal: 16,
      marginTop: 4,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: 'rgba(254, 153, 0, 0.12)',
    },
    infoText: {
      flex: 1,
      color: BrandColors.orange,
      fontSize: 11,
      fontWeight: '600',
    },
    infoAction: { color: BrandColors.orange, fontSize: 11, fontWeight: '800' },
    emptyFilterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: 16,
      marginTop: 16,
      marginBottom: 16,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: isDark
        ? 'rgba(255, 255, 255, 0.06)'
        : 'rgba(0, 0, 0, 0.05)',
    },
    emptyFilterText: {
      flex: 1,
      color: isDark ? 'rgba(255, 255, 255, 0.7)' : '#4B5563',
      fontSize: 12,
      fontWeight: '600',
    },
    emptyFilterAction: {
      color: BrandColors.orange,
      fontSize: 12,
      fontWeight: '800',
    },
  });
