// Card de rotas no fim do mapa (estilo Strava). DESIGN ORIGINAL RESTAURADO.
// Antes era mock `[1,2]`; agora funcional/data-driven, mas MESMO visual. Aditivo.
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { BrandColors } from '@/constants/palette';
import { useMapColors, type MapPalette } from '@/constants/mapTheme';
import { formatRouteDistance, formatRouteDuration } from '@/utils/routeDrawing';
import { poiCategoryIcon } from '@/utils/poi';
import type { NearbyPoi } from '@/types/poi';
import type { PlannedRoute, RoutePoint } from '@/types/plannedRoute';

export interface MapRouteCard {
  id: string;
  name: string;
  distanceMeters: number;
  estimatedDurationSeconds: number;
  points?: RoutePoint[];
  snapped?: boolean;
  provider?: string;
  source?: string;
  profile?: string;
  locationLabel?: string;
  locationDistanceMeters?: number;
  badge?: string;
  imageUrl?: string;
  /** Origem da foto; `*_nearby` indica imagem dos arredores. */
  imageSource?: string | null;
  saved?: boolean;
  planned?: PlannedRoute;
  /** Ponto de interesse que originou a sugestão de rota. */
  poi?: NearbyPoi;
  /** Texto da etiqueta inferior (default: "Em alta hoje"). */
  specialTag?: string;
  /** Mostra spinner no card (gerando a rota). */
  loading?: boolean;
  /** Esconde distância/duração (sugestão ainda sem rota). */
  hideStats?: boolean;
}

interface MapRouteCarouselProps {
  routes?: MapRouteCard[];
  activeRouteId?: string | null;
  onPressRoute?: (route: MapRouteCard) => void;
  /** Ganho de elevação calculado por rota (metros). */
  elevationsByRouteId?: Record<string, number | null>;
}

/** Foto do card com fallback: nunca deixa a área cinza/vazia. */
function CardPhoto({
  uri,
  category,
  styles,
}: {
  uri?: string;
  category?: string;
  styles: ReturnType<typeof createStyles>;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (!uri || failed) {
    return (
      <View style={styles.routeImagePlaceholder}>
        <Ionicons
          name={category ? poiCategoryIcon(category) : 'git-network-outline'}
          size={26}
          color={BrandColors.accentText}
        />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={styles.routeImage}
      onError={() => setFailed(true)}
    />
  );
}

export const MapRouteCarousel = ({
  routes = [],
  activeRouteId = null,
  onPressRoute,
  elevationsByRouteId,
}: MapRouteCarouselProps) => {
  const colors = useMapColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // sem mock `[1,2]`: lista real; mantém o MESMO visual.
  const items = routes;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.carousel} contentContainerStyle={styles.carouselContent}>
      {items.map((route, i) => {
        const active = activeRouteId != null && route.id === activeRouteId;
        const distance = formatRouteDistance(route.distanceMeters || 0);
        const duration =
          route.estimatedDurationSeconds > 0
            ? formatRouteDuration(route.estimatedDurationSeconds)
            : null;
        const loc =
          route.locationLabel ??
          (route.locationDistanceMeters != null ? `A ${formatRouteDistance(route.locationDistanceMeters)} de distância` : undefined);
        const elevation = elevationsByRouteId?.[route.id];
        const isNearbyPhoto =
          !!route.imageUrl &&
          !!route.imageSource &&
          /nearby/.test(route.imageSource);
        return (
          <TouchableOpacity
            key={route.id ?? i}
            style={[styles.routeCard, active && { borderColor: BrandColors.orange }]}
            activeOpacity={0.9}
            onPress={() => onPressRoute?.(route)}
            accessibilityRole="button"
            accessibilityLabel={`Rota ${route.name}`}
          >
            <CardPhoto
              uri={route.imageUrl}
              category={
                route.poi ? String(route.poi.category) : undefined
              }
              styles={styles}
            />
            <View style={styles.routeInfo}>
              <View style={styles.routeNameRow}>
                <Text style={styles.routeName} numberOfLines={1}>{route.name}</Text>
                {route.loading ? (
                  <ActivityIndicator size="small" color={BrandColors.orange} />
                ) : (
                  <Ionicons
                    name={route.poi ? 'navigate-outline' : route.saved ? 'bookmark' : 'bookmark-outline'}
                    size={16}
                    color={colors.textPrimary}
                  />
                )}
              </View>
              <View style={styles.badgeRow}>
                <View style={styles.badgeComfort}><Text style={styles.badgeComfortText}>{route.badge ?? 'PLANO'}</Text></View>
                {!route.hideStats ? (
                  <Text style={styles.routeStats}>
                    {distance}
                    {duration ? ` • ${duration}` : ''}
                    {elevation != null ? ` • +${elevation} m` : ''}
                  </Text>
                ) : null}
              </View>
              <View style={styles.locationInfo}>
                <Ionicons name="locate" size={14} color={colors.textPrimary} />
                <Text style={styles.locationText} numberOfLines={1}>{loc ?? '—'}</Text>
              </View>
              <View style={styles.specialTag}>
                <Ionicons
                  name={isNearbyPhoto ? 'image-outline' : 'flame'}
                  size={14}
                  color={BrandColors.orange}
                />
                <Text style={styles.specialTagText}>
                  {isNearbyPhoto
                    ? 'Foto do entorno'
                    : route.specialTag ?? 'Em alta hoje'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const createStyles = (colors: MapPalette) =>
  StyleSheet.create({
    carousel: { marginTop: 16, marginBottom: 16 },
    carouselContent: { paddingHorizontal: 16, gap: 12 },
    routeCard: { width: 320, backgroundColor: colors.surface, borderRadius: 16, flexDirection: 'row', overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
    routeImage: { width: 105, backgroundColor: BrandColors.orange },
    routeImagePlaceholder: {
      width: 105,
      backgroundColor: BrandColors.orange,
      alignItems: 'center',
      justifyContent: 'center',
    },
    routeInfo: { padding: 14, flex: 1, gap: 6 },
    routeNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    routeName: { color: colors.textPrimary, fontSize: 15, fontWeight: '800', flex: 1, marginRight: 8 },
    badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    badgeComfort: { backgroundColor: 'rgba(254, 153, 0, 0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: BrandColors.orange },
    badgeComfortText: { color: BrandColors.orange, fontSize: 10.5, fontWeight: '800' },
    routeStats: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
    locationInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    locationText: { color: colors.textPrimary, fontSize: 13, fontWeight: '600', flexShrink: 1 },
    specialTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    specialTagText: { color: BrandColors.orange, fontSize: 13, fontWeight: '700' },
  });

export default MapRouteCarousel;
