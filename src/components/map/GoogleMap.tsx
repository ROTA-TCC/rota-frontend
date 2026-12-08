import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Linking,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors } from '@/constants/palette';
import MapView, {
  Heatmap,
  Marker,
  Polygon,
  Polyline,
  PROVIDER_GOOGLE,
  type Details,
  type MapType,
  type Region,
} from 'react-native-maps';
import {
  HEATMAP_OPTIONS,
  HEATMAP_VISUALS,
  MAP_STYLE_OPTIONS,
  MAP_STYLE_TO_MAP_TYPE,
  TERRAIN_OPTIONS,
} from '@/constants/mapLayers';
import { useMapSettings } from '@/providers/MapSettingsProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { useFeedback, type FeedbackDialogAction } from '@/providers/FeedbackProvider';
import {
  fetchCycleways,
  type Cycleway,
  type CyclewayBounds,
} from '@/services/api/cyclewaysService';
import { useIsPro } from '@/hooks/useIsPro';
import { getCommunityHeatmapPoints } from '@/services/api/mapOverlaysService';
import { haversineMeters } from '@/utils/routeDrawing';
import { poiCategoryIcon } from '@/utils/poi';
import {
  buildHeatmapPoints,
  fetchTerrainCells,
  getViewWidthKm,
  type TerrainCell,
  type WeightedHeatPoint,
} from '@/utils/mapOverlays';

interface GoogleMapProps {
  center: [number, number];
  zoom: number;
  style?: any;
  route?: [number, number][];
  pois?: { latitude: number; longitude: number; title?: string; category?: string }[];
  /** Chamado ao tocar em um marcador de ponto de interesse. */
  onPoiPress?: (poiIndex: number) => void;
  /** Chamado ao tocar em uma ciclovia real do OpenStreetMap. */
  onCyclewayPress?: (cycleway: Cycleway) => void;
  /** Percurso pessoal salvo usado quando não há `route` registrada no mapa. */
  personalHeatmapRoute?: [number, number][];
  showMarker?: boolean;
  routeColor?: string;
  fitToRoute?: boolean;
  fitPadding?: number;
  mapType?: MapType;
  useGlobalMapSettings?: boolean;
  /** Traçado sendo desenhado agora (dedo no mapa). */
  draftRoute?: [number, number][];
  /** Rota planejada concluída/salva. */
  plannedRoute?: [number, number][];
  plannedRouteVariant?: 'active' | 'reference';
  showPlannedEndpoints?: boolean;
  /** Mostra marcadores de início/fim no traçado `route`. */
  showRouteEndpoints?: boolean;
  drawingEnabled?: boolean;
  onDrawPoint?: (point: [number, number]) => void;
  /** Impede o mapa de reposicionar a câmera automaticamente. */
  freezeCamera?: boolean;
  fitToPlannedRoute?: boolean;
  fitTop?: number;
  fitBottom?: number;
  fitKey?: string | number;
  /** Muda para forçar a câmera a voltar para `center` (ex.: botão de localização). */
  recenterKey?: number;
  [key: string]: any;
}

const TILE_SIZE = 256;

type MapStyle = NonNullable<React.ComponentProps<typeof MapView>['customMapStyle']>;

const DARK_MAP_STYLE: MapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a1a' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a8a8a' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a1a' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2a2a2a' }] },
  { featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#bdbdbd' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#17251b' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2c2c2c' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1f1f1f' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3c3c3c' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#2b2b2b' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#242424' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4e5f70' }] },
];

const WINTER_MAP_STYLE: MapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#edf4f7' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#43545f' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#ffffff' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#c9d7df' }] },
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#f3f8f9' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#dce9e5' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#c8d6df' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#586a75' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#d6e4ea' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#b8d7e8' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#52768a' }] },
];

function buildRegion(
  center: [number, number],
  zoom: number,
  size: { width: number; height: number }
): Region {
  const degreesPerPoint = 360 / (TILE_SIZE * Math.pow(2, zoom));
  const longitudeDelta = size.width * degreesPerPoint;
  const latitudeDelta =
    size.height * degreesPerPoint * Math.cos((center[0] * Math.PI) / 180);

  return {
    latitude: center[0],
    longitude: center[1],
    latitudeDelta,
    longitudeDelta,
  };
}

const regionToCyclewayBounds = (region: Region): CyclewayBounds => {
  const latitudeDelta = Number.isFinite(region.latitudeDelta)
    ? Math.abs(region.latitudeDelta)
    : 0;
  const longitudeDelta = Number.isFinite(region.longitudeDelta)
    ? Math.abs(region.longitudeDelta)
    : 0;
  const latitude = Number.isFinite(region.latitude) ? region.latitude : 0;
  const longitude = Number.isFinite(region.longitude) ? region.longitude : 0;

  return {
    south: latitude - latitudeDelta / 2,
    west: longitude - longitudeDelta / 2,
    north: latitude + latitudeDelta / 2,
    east: longitude + longitudeDelta / 2,
  };
};

const expandCyclewayBounds = (
  bounds: CyclewayBounds,
  ratio = 0.45
): CyclewayBounds => {
  const latitudePadding = (bounds.north - bounds.south) * ratio;
  const longitudePadding = (bounds.east - bounds.west) * ratio;

  return {
    south: bounds.south - latitudePadding,
    west: bounds.west - longitudePadding,
    north: bounds.north + latitudePadding,
    east: bounds.east + longitudePadding,
  };
};

const cyclewayBoundsContain = (
  outer: CyclewayBounds,
  inner: CyclewayBounds
): boolean =>
  outer.south <= inner.south &&
  outer.west <= inner.west &&
  outer.north >= inner.north &&
  outer.east >= inner.east;

const mergeCycleways = (
  current: Cycleway[],
  incoming: Cycleway[]
): Cycleway[] => {
  const byId = new Map(current.map((cycleway) => [cycleway.id, cycleway]));
  incoming.forEach((cycleway) => byId.set(cycleway.id, cycleway));
  return [...byId.values()];
};

const CYCLEWAY_COLORS: Record<Cycleway['kind'], string> = {
  cycleway: BrandColors.blue,
  designated: BrandColors.green,
  lane: BrandColors.orange,
  track: BrandColors.green,
  shared: BrandColors.blue,
};

const CYCLEWAY_KIND_LABELS: Record<Cycleway['kind'], string> = {
  cycleway: 'Ciclovia',
  designated: 'Via para ciclistas',
  lane: 'Ciclofaixa',
  track: 'Ciclovia protegida',
  shared: 'Via compartilhada',
};

export function GoogleMap({
  center,
  zoom,
  style,
  route,
  pois,
  onPoiPress,
  onCyclewayPress,
  personalHeatmapRoute,
  showMarker = false,
  routeColor = BrandColors.orange,
  fitToRoute = false,
  fitPadding = 28,
  mapType,
  useGlobalMapSettings = false,
  draftRoute,
  plannedRoute,
  plannedRouteVariant = 'active',
  showPlannedEndpoints = true,
  showRouteEndpoints = false,
  drawingEnabled = false,
  onDrawPoint,
  freezeCamera = false,
  fitToPlannedRoute = false,
  fitTop,
  fitBottom,
  fitKey,
  recenterKey,
  ...rest
}: GoogleMapProps) {
  const { isDark } = useTheme();
  const { showDialog } = useFeedback();
  const { settings } = useMapSettings();
  const isPro = useIsPro(useGlobalMapSettings);
  const styles = useMemo(() => createStyles(isDark), [isDark]);
  const mapRef = useRef<MapView>(null);
  const layoutRef = useRef({
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  });
  const hasPositionedRef = useRef(false);
  const [isLayoutReady, setIsLayoutReady] = useState(false);
  const [initialRegion] = useState(() =>
    buildRegion(center, zoom, {
      width: Dimensions.get('window').width,
      height: Dimensions.get('window').height,
    })
  );
  const [latitude, longitude] = center;
  const [overlayAnchor, setOverlayAnchor] = useState<[number, number]>(center);
  const mapRegionRef = useRef<Region>(initialRegion);
  const [cyclewayQueryRegion, setCyclewayQueryRegion] =
    useState<Region>(initialRegion);
  const lastCyclewayQueryBoundsRef = useRef<CyclewayBounds | null>(null);
  const overlayAnchorRef = useRef<[number, number]>(center);
  const lastDrawPointRef = useRef<{
    point: [number, number];
    at: number;
  } | null>(null);
  const lastRecenterKeyRef = useRef<number | undefined>(recenterKey);

  useEffect(() => {
    if (!drawingEnabled) {
      lastDrawPointRef.current = null;
    }
  }, [drawingEnabled]);

  const emitDrawPoint = useCallback(
    (latitude: number, longitude: number) => {
      if (!onDrawPoint) return;

      const now = Date.now();
      const point: [number, number] = [latitude, longitude];
      const last = lastDrawPointRef.current;

      if (last && now - last.at < 30) return;
      if (last && haversineMeters(last.point, point) < 2) return;

      lastDrawPointRef.current = { point, at: now };
      onDrawPoint(point);
    },
    [onDrawPoint]
  );

  const handleDrawEvent = useCallback(
    (event: any) => {
      const touches = event?.nativeEvent?.numberOfTouches;
      if (typeof touches === 'number' && touches > 1) return;

      const coordinate = event?.nativeEvent?.coordinate;
      if (!coordinate) return;
      emitDrawPoint(coordinate.latitude, coordinate.longitude);
    },
    [emitDrawPoint]
  );

  const callerOnRegionChangeComplete = rest.onRegionChangeComplete;
  const showCycleways =
    useGlobalMapSettings && settings.layers.includes('cycleways');

  const handleRegionChangeComplete = useCallback(
    (region: Region, details: Details) => {
      mapRegionRef.current = region;

      if (showCycleways) {
        const currentBounds = regionToCyclewayBounds(region);
        const loadedBounds = lastCyclewayQueryBoundsRef.current;

        if (
          !loadedBounds ||
          !cyclewayBoundsContain(loadedBounds, currentBounds)
        ) {
          setCyclewayQueryRegion(region);
        }
      }

      callerOnRegionChangeComplete?.(region, details);
    },
    [callerOnRegionChangeComplete, showCycleways]
  );

  const handleCyclewayPress = useCallback(
    (cycleway: Cycleway) => {
      if (onCyclewayPress) {
        onCyclewayPress(cycleway);
        return;
      }

      const details = [
        CYCLEWAY_KIND_LABELS[cycleway.kind],
        cycleway.surface ? `Piso: ${cycleway.surface}` : null,
        cycleway.oneway ? 'Sentido único' : null,
        cycleway.lit === true
          ? 'Iluminada'
          : cycleway.lit === false
            ? 'Sem iluminação'
            : null,
      ]
        .filter(Boolean)
        .join('\n');

      const actions: FeedbackDialogAction[] = [
        ...(cycleway.osmUrl
          ? [
              {
                id: 'osm',
                label: 'Abrir no OpenStreetMap',
                onPress: () => {
                  if (cycleway.osmUrl) {
                    void Linking.openURL(cycleway.osmUrl).catch(() => undefined);
                  }
                },
              } satisfies FeedbackDialogAction,
            ]
          : []),
        { id: 'close', label: 'Fechar', style: 'cancel' },
      ];

      showDialog({
        title: cycleway.name ?? 'Ciclovia',
        message: details || undefined,
        variant: 'info',
        actions,
      });
    },
    [onCyclewayPress, showDialog]
  );

  useEffect(() => {
    const threshold = Math.max(
      0.0006,
      (getViewWidthKm(zoom) * 0.3) / 111.32
    );
    const [anchorLatitude, anchorLongitude] = overlayAnchorRef.current;

    if (
      Math.abs(center[0] - anchorLatitude) > threshold ||
      Math.abs(center[1] - anchorLongitude) > threshold
    ) {
      overlayAnchorRef.current = center;
      setOverlayAnchor(center);
    }
  }, [center, zoom]);

  const selectedMapStyle = useGlobalMapSettings
    ? settings.mapStyle
    : 'standard';
  const mapStyleOption = MAP_STYLE_OPTIONS.find(
    (option) => option.id === selectedMapStyle
  );
  const effectiveMapStyle =
    mapStyleOption?.locked && !isPro ? 'standard' : selectedMapStyle;
  const effectiveMapType: MapType = useGlobalMapSettings
    ? MAP_STYLE_TO_MAP_TYPE[effectiveMapStyle]
    : mapType ?? 'standard';

  const activeHeatmapCandidate = useGlobalMapSettings
    ? settings.heatmap
    : null;
  const heatmapOption = HEATMAP_OPTIONS.find(
    (option) => option.id === activeHeatmapCandidate
  );
  const activeHeatmap =
    activeHeatmapCandidate && (!heatmapOption?.locked || isPro)
      ? activeHeatmapCandidate
      : null;
  const visiblePois =
    useGlobalMapSettings && !settings.layers.includes('pois')
      ? []
      : pois ?? [];

  const activeTerrainCandidate = useGlobalMapSettings
    ? settings.terrain
    : null;
  const terrainOption = TERRAIN_OPTIONS.find(
    (option) => option.id === activeTerrainCandidate
  );
  const activeTerrain =
    activeTerrainCandidate && (!terrainOption?.locked || isPro)
      ? activeTerrainCandidate
      : null;

  const heatmapVisual = activeHeatmap
    ? HEATMAP_VISUALS[activeHeatmap]
    : null;
  const personalRoute =
    activeHeatmap === 'personal'
      ? route && route.length > 2
        ? route
        : personalHeatmapRoute
      : undefined;

  const [heatmapPoints, setHeatmapPoints] = useState<WeightedHeatPoint[]>([]);
  const [cycleways, setCycleways] = useState<Cycleway[]>([]);
  const renderableHeatmapPoints = heatmapPoints.filter(
    (point) =>
      point != null &&
      Number.isFinite(point.latitude) &&
      Number.isFinite(point.longitude) &&
      point.latitude >= -90 &&
      point.latitude <= 90 &&
      point.longitude >= -180 &&
      point.longitude <= 180 &&
      Number.isFinite(point.weight ?? 1) &&
      (point.weight ?? 1) > 0
  );

  useEffect(() => {
    let cancelled = false;

    if (!activeHeatmap) {
      setHeatmapPoints([]);
      return () => {
        cancelled = true;
      };
    }

    if (activeHeatmap === 'personal') {
      setHeatmapPoints(
        buildHeatmapPoints(
          overlayAnchor,
          activeHeatmap,
          zoom,
          personalRoute ?? []
        )
      );
      return () => {
        cancelled = true;
      };
    }

    const controller = new AbortController();
    setHeatmapPoints([]);

    // Global, weekly and night heatmaps come from anonymous, privacy-filtered
    // community aggregation on the backend; never render synthetic fallbacks.
    const halfViewKm = getViewWidthKm(zoom) / 2;
    const latitudeSpan = halfViewKm / 111.32;
    const longitudeSpan =
      halfViewKm /
      (111.32 *
        Math.max(0.2, Math.cos((overlayAnchor[0] * Math.PI) / 180)));
    const [latitude, longitude] = overlayAnchor;

    void getCommunityHeatmapPoints(
      activeHeatmap,
      {
        south: Math.max(-90, latitude - latitudeSpan),
        west: Math.max(-180, longitude - longitudeSpan),
        north: Math.min(90, latitude + latitudeSpan),
        east: Math.min(180, longitude + longitudeSpan),
      },
      controller.signal
    )
      .then((points) => {
        if (!cancelled) setHeatmapPoints(points);
      })
      .catch(() => {
        if (!cancelled) setHeatmapPoints([]);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeHeatmap, overlayAnchor, personalRoute, zoom]);

  useEffect(() => {
    if (!showCycleways) {
      lastCyclewayQueryBoundsRef.current = null;
      setCycleways([]);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const timer = setTimeout(() => {
      const queryRegion = lastCyclewayQueryBoundsRef.current
        ? cyclewayQueryRegion
        : mapRegionRef.current;
      const queryBounds = expandCyclewayBounds(
        regionToCyclewayBounds(queryRegion)
      );

      lastCyclewayQueryBoundsRef.current = queryBounds;

      fetchCycleways(queryBounds, { signal: controller.signal })
        .then((realCycleways) => {
          if (cancelled) return;
          setCycleways((current) => mergeCycleways(current, realCycleways));
        })
        .catch(() => {
          if (cancelled || controller.signal.aborted) return;
          lastCyclewayQueryBoundsRef.current = null;
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [cyclewayQueryRegion, showCycleways]);

  const [terrainCells, setTerrainCells] = useState<TerrainCell[]>([]);

  useEffect(() => {
    let cancelled = false;

    if (!activeTerrain) {
      setTerrainCells([]);
      return () => {
        cancelled = true;
      };
    }

    setTerrainCells([]);

    void fetchTerrainCells(overlayAnchor, zoom, activeTerrain)
      .then((cells) => {
        if (!cancelled) setTerrainCells(cells);
      })
      .catch(() => {
        if (!cancelled) setTerrainCells([]);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTerrain, overlayAnchor, zoom]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      layoutRef.current = { width, height };
      setIsLayoutReady(true);
    }
  }, []);

  const draftCoordinates = useMemo(
    () =>
      (draftRoute ?? []).map(([latitude, longitude]) => ({
        latitude,
        longitude,
      })),
    [draftRoute]
  );

  const plannedCoordinates = useMemo(
    () =>
      (plannedRoute ?? []).map(([latitude, longitude]) => ({
        latitude,
        longitude,
      })),
    [plannedRoute]
  );

  const plannedStart = plannedCoordinates[0];
  const plannedEnd = plannedCoordinates[plannedCoordinates.length - 1];
  const draftStart = draftCoordinates[0];
  const draftTip = draftCoordinates[draftCoordinates.length - 1];
  const isReferenceRoute = plannedRouteVariant === 'reference';

  useEffect(() => {
    if (!isLayoutReady) return;

    // Enquanto o usuário desenha, o mapa não pode se mover sozinho.
    if (drawingEnabled || freezeCamera) {
      hasPositionedRef.current = true;
      return;
    }

    if (fitToPlannedRoute && plannedRoute && plannedRoute.length > 1) {
      hasPositionedRef.current = true;
      return;
    }

    if (fitToRoute && route && route.length > 1) {
      mapRef.current?.fitToCoordinates(
        route.map(([latitude, longitude]) => ({ latitude, longitude })),
        {
          edgePadding: {
            top: fitPadding,
            right: fitPadding,
            bottom: fitPadding,
            left: fitPadding,
          },
          animated: hasPositionedRef.current,
        }
      );
      hasPositionedRef.current = true;
      return;
    }

    const region = buildRegion([latitude, longitude], zoom, layoutRef.current);
    mapRef.current?.animateToRegion(region, hasPositionedRef.current ? 500 : 0);
    hasPositionedRef.current = true;
  }, [
    drawingEnabled,
    fitPadding,
    fitToPlannedRoute,
    fitToRoute,
    freezeCamera,
    isLayoutReady,
    latitude,
    longitude,
    plannedRoute,
    route,
    zoom,
  ]);

  useEffect(() => {
    if (
      !isLayoutReady ||
      !fitToPlannedRoute ||
      !plannedRoute ||
      plannedRoute.length < 2
    ) {
      return;
    }

    const top = fitTop ?? fitPadding;
    const bottom = fitBottom ?? fitPadding;

    mapRef.current?.fitToCoordinates(
      plannedRoute.map(([latitude, longitude]) => ({ latitude, longitude })),
      {
        edgePadding: {
          top,
          right: fitPadding,
          bottom,
          left: fitPadding,
        },
        animated: hasPositionedRef.current,
      }
    );
    hasPositionedRef.current = true;
  }, [
    fitBottom,
    fitKey,
    fitPadding,
    fitToPlannedRoute,
    fitTop,
    isLayoutReady,
    plannedRoute,
  ]);

  // Recentralização sob demanda (botão "minha localização"): acontece mesmo
  // quando a câmera está presa a uma rota em exibição ou em modo de desenho.
  useEffect(() => {
    if (!isLayoutReady || recenterKey === undefined) return;
    if (lastRecenterKeyRef.current === recenterKey) return;
    lastRecenterKeyRef.current = recenterKey;

    mapRef.current?.animateToRegion(
      buildRegion([latitude, longitude], zoom, layoutRef.current),
      500
    );
    hasPositionedRef.current = true;
  }, [isLayoutReady, latitude, longitude, recenterKey, zoom]);

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        mapType={effectiveMapType}
        customMapStyle={
          effectiveMapType === 'standard'
            ? effectiveMapStyle === 'winter'
              ? WINTER_MAP_STYLE
              : isDark
                ? DARK_MAP_STYLE
                : []
            : []
        }
        showsMyLocationButton={false}
        showsCompass={false}
        showsScale={false}
        toolbarEnabled={false}
        pitchEnabled={false}
        moveOnMarkerPress={false}
        onLayout={handleLayout}
        {...rest}
        scrollEnabled={drawingEnabled ? false : (rest.scrollEnabled ?? true)}
        zoomEnabled={drawingEnabled ? false : (rest.zoomEnabled ?? true)}
        rotateEnabled={drawingEnabled ? false : (rest.rotateEnabled ?? true)}
        onPanDrag={drawingEnabled ? handleDrawEvent : rest.onPanDrag}
        onPress={drawingEnabled ? handleDrawEvent : rest.onPress}
        onRegionChangeComplete={handleRegionChangeComplete}
      >
        {heatmapVisual && renderableHeatmapPoints.length > 0 ? (
          <Heatmap
            key={`heatmap-${activeHeatmap}`}
            points={renderableHeatmapPoints}
            gradient={{
              colorMapSize: 256,
              colors: heatmapVisual.colors,
              startPoints: heatmapVisual.startPoints,
            }}
            radius={heatmapVisual.radius}
            opacity={heatmapVisual.opacity}
          />
        ) : null}

        {terrainCells.map((cell) => (
          <Polygon
            key={cell.id}
            coordinates={cell.coordinates}
            fillColor={cell.fillColor}
            strokeColor={cell.strokeColor}
            strokeWidth={0.5}
            zIndex={2}
          />
        ))}

        {cycleways.map((cycleway) => (
          <Polyline
            key={cycleway.id}
            coordinates={cycleway.coordinates}
            strokeColor={CYCLEWAY_COLORS[cycleway.kind]}
            strokeWidth={cycleway.kind === 'lane' ? 3 : 4}
            lineCap="round"
            lineJoin="round"
            tappable
            onPress={() => handleCyclewayPress(cycleway)}
            zIndex={3}
          />
        ))}

        {showMarker && (
          <Marker
            coordinate={{ latitude, longitude }}
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={10}
          >
            <View style={styles.markerOuter}>
              <View style={styles.markerInner} />
            </View>
          </Marker>
        )}

        {route && route.length > 0 && (
          <Polyline
            coordinates={route.map(([latitude, longitude]) => ({ latitude, longitude }))}
            strokeColor={routeColor}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
            zIndex={4}
          />
        )}

        {showRouteEndpoints && route && route.length > 1 && (
          <>
            <Marker
              coordinate={{ latitude: route[0][0], longitude: route[0][1] }}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={6}
            >
              <View style={[styles.routeEndpoint, styles.routeEndpointStart]} />
            </Marker>
            <Marker
              coordinate={{ latitude: route[route.length - 1][0], longitude: route[route.length - 1][1] }}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={6}
            >
              <View style={[styles.routeEndpoint, styles.routeEndpointEnd]} />
            </Marker>
          </>
        )}

        {draftCoordinates.length > 0 && (
          <>
            <Polyline
              coordinates={draftCoordinates}
              strokeColor="rgba(254, 153, 0, 0.18)"
              strokeWidth={16}
              lineCap="round"
              lineJoin="round"
              zIndex={7}
            />
            <Polyline
              coordinates={draftCoordinates}
              strokeColor={isDark ? '#0B0B0F' : '#FFFFFF'}
              strokeWidth={9}
              lineCap="round"
              lineJoin="round"
              zIndex={8}
            />
            <Polyline
              coordinates={draftCoordinates}
              strokeColor={BrandColors.orange}
              strokeWidth={4.5}
              lineCap="round"
              lineJoin="round"
              zIndex={9}
            />
            {draftStart ? (
              <Marker
                coordinate={draftStart}
                anchor={{ x: 0.5, y: 0.5 }}
                zIndex={12}
              >
                <View style={styles.draftStart}>
                  <View style={styles.draftStartDot} />
                </View>
              </Marker>
            ) : null}
            {draftTip && draftCoordinates.length > 1 ? (
              <Marker
                coordinate={draftTip}
                anchor={{ x: 0.5, y: 0.5 }}
                zIndex={13}
              >
                <View style={styles.draftTip} />
              </Marker>
            ) : null}
          </>
        )}

        {plannedCoordinates.length > 1 && (
          <>
            <Polyline
              coordinates={plannedCoordinates}
              strokeColor={
                isReferenceRoute
                  ? 'rgba(254, 153, 0, 0.14)'
                  : 'rgba(254, 153, 0, 0.22)'
              }
              strokeWidth={isReferenceRoute ? 13 : 18}
              lineCap="round"
              lineJoin="round"
              zIndex={7}
            />
            <Polyline
              coordinates={plannedCoordinates}
              strokeColor={
                isReferenceRoute
                  ? 'rgba(11, 11, 15, 0.55)'
                  : isDark
                    ? '#0B0B0F'
                    : '#FFFFFF'
              }
              strokeWidth={isReferenceRoute ? 7 : 10}
              lineCap="round"
              lineJoin="round"
              zIndex={8}
            />
            <Polyline
              coordinates={plannedCoordinates}
              strokeColor={isReferenceRoute ? BrandColors.blue : BrandColors.orange}
              strokeWidth={isReferenceRoute ? 3.5 : 5}
              lineCap="round"
              lineJoin="round"
              lineDashPattern={isReferenceRoute ? [12, 8] : undefined}
              zIndex={9}
            />
            {!isReferenceRoute ? (
              <Polyline
                coordinates={plannedCoordinates}
                strokeColor="rgba(255, 255, 255, 0.7)"
                strokeWidth={1.4}
                lineCap="round"
                lineJoin="round"
                zIndex={10}
              />
            ) : null}
            {showPlannedEndpoints && plannedStart ? (
              <Marker
                coordinate={plannedStart}
                anchor={{ x: 0.5, y: 0.5 }}
                zIndex={14}
              >
                <View style={styles.planStart}>
                  <View style={styles.planStartDot} />
                </View>
              </Marker>
            ) : null}
            {showPlannedEndpoints && plannedEnd ? (
              <Marker
                coordinate={plannedEnd}
                anchor={{ x: 0.5, y: 0.5 }}
                zIndex={14}
              >
                <View style={styles.planEnd}>
                  <Ionicons name="flag" size={12} color={BrandColors.accentText} />
                </View>
              </Marker>
            ) : null}
          </>
        )}

        {visiblePois.map((poi, index) => (
          <Marker
            key={`poi-${index}-${poi.latitude}-${poi.longitude}`}
            coordinate={{ latitude: poi.latitude, longitude: poi.longitude }}
            anchor={{ x: 0.5, y: 0.5 }}
            title={poi.title}
            description={poi.category}
            onPress={() => onPoiPress?.(index)}
            zIndex={6}
          >
            <View style={styles.poiMarker}>
              <Ionicons
                name={poiCategoryIcon(poi.category)}
                size={13}
                color={BrandColors.accentText}
              />
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: isDark ? '#070707' : '#F5F5F7', overflow: 'hidden' },
    markerOuter: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: '#FFFFFF',
      backgroundColor: BrandColors.blue,
      justifyContent: 'center',
      alignItems: 'center',
    },
    markerInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: BrandColors.blue,
    },
    draftStart: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 3,
      borderColor: '#FFFFFF',
      backgroundColor: BrandColors.orange,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.32,
      shadowRadius: 5,
      elevation: 5,
    },
    draftStartDot: {
      flex: 1,
      margin: 4,
      borderRadius: 4,
      backgroundColor: '#FFFFFF',
    },
    draftTip: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 3,
      borderColor: '#FFFFFF',
      backgroundColor: BrandColors.orange,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.35,
      shadowRadius: 6,
      elevation: 6,
    },
    planStart: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 2,
      borderColor: '#FFFFFF',
      backgroundColor: '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.32,
      shadowRadius: 6,
      elevation: 6,
    },
    planStartDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: BrandColors.orange,
    },
    planEnd: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: '#FFFFFF',
      backgroundColor: BrandColors.orange,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.35,
      shadowRadius: 6,
      elevation: 6,
    },
    routeEndpoint: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: '#ffffff' },
    routeEndpointStart: { backgroundColor: BrandColors.green },
    routeEndpointEnd: { backgroundColor: BrandColors.orange },
    poiMarker: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 2,
      borderColor: '#FFFFFF',
      backgroundColor: BrandColors.orange,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.28,
      shadowRadius: 4,
      elevation: 4,
    },
  });
