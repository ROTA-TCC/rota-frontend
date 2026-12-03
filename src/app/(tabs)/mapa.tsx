import React, { useMemo, useState } from 'react';
import { StyleSheet, View, StatusBar, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { GoogleMap } from '@/components/map/GoogleMap';
import { MapSearchBar } from '@/components/map/MapSearchBar';
import { MapFilterCarousel } from '@/components/map/MapFilterCarousel';
import { MapFab } from '@/components/map/MapFab';
import { MapRouteCarousel } from '@/components/map/MapRouteCarousel';
import { MapBottomSheet } from '@/components/map/MapBottomSheet';
import { SavedRoutesSheet } from '@/components/map/SavedRoutesSheet';
import { MapLayersSheet } from '@/components/map/layers/MapLayersSheet';
import { RouteBuilderLayer } from '@/components/map/RouteBuilderLayer';
import { usePlannedRoute } from '@/providers/PlannedRouteProvider';
import { useTheme } from '@/providers/ThemeProvider';

export default function MapaScreen() {
  const { isDark } = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(isDark), [isDark]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [layersVisible, setLayersVisible] = useState(false);
  const [routesVisible, setRoutesVisible] = useState(false);
  const [activeOption, setActiveOption] = useState('rotas');

  const {
    mode,
    isBuilderActive,
    isDrawing,
    draftPoints,
    reviewRoute,
    setActiveRoute,
    beginCreate,
    addDraftPoint,
    dismissBuilder,
  } = usePlannedRoute();

  const showingReview = mode === 'review' && !!reviewRoute;
  // Rotas salvas não ficam presas no mapa: só o traçado em edição é exibido.
  const plannedRoute = showingReview ? reviewRoute?.points : undefined;
  const draftRoute =
    mode === 'drawing' || mode === 'snapping' ? draftPoints : undefined;

  const fitKey = showingReview
    ? `review-${reviewRoute?.points.length ?? 0}`
    : undefined;

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <GoogleMap
        center={[-23.55052, -46.633308]}
        zoom={13}
        style={styles.map}
        useGlobalMapSettings
        drawingEnabled={isDrawing}
        onDrawPoint={addDraftPoint}
        freezeCamera={mode === 'snapping'}
        draftRoute={draftRoute}
        plannedRoute={plannedRoute}
        showPlannedEndpoints
        fitToPlannedRoute={!!plannedRoute && plannedRoute.length > 1}
        fitKey={fitKey}
        fitTop={150}
        fitBottom={300}
      />

      <View style={styles.uiLayer} pointerEvents="box-none">
        {!isBuilderActive ? (
          <View pointerEvents="box-none" style={styles.topSection}>
            <View style={styles.searchWrapper}>
              <MapSearchBar />
            </View>
            <View style={styles.filterWrapper}>
              <MapFilterCarousel
                onFilterPress={(filter) => {
                  if (filter === 'Rotas') {
                    setRoutesVisible(true);
                  } else {
                    setSheetVisible(true);
                  }
                }}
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
                onCreateRoute={beginCreate}
              />
              <MapRouteCarousel />
            </>
          ) : null}
        </View>
      </View>

      <RouteBuilderLayer
        allowStartRun
        onStartRun={() => {
          dismissBuilder();
          router.push('/run/active-run?type=normal');
        }}
      />

      {sheetVisible && (
        <MapBottomSheet
          activeOption={activeOption}
          onSelect={(id) => {
            setActiveOption(id);
            setSheetVisible(false);
          }}
          onClose={() => setSheetVisible(false)}
        />
      )}

      <SavedRoutesSheet
        visible={routesVisible}
        onClose={() => setRoutesVisible(false)}
        onPick={(route) => {
          setActiveRoute(route);
          router.push('/run/active-run?type=normal');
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
      paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 16 : 54,
      paddingBottom: 16,
      zIndex: 10,
    },
    topSection: {
      width: '100%',
    },
    bottomSection: {
      width: '100%',
    },
    searchWrapper: {
      paddingHorizontal: 16,
    },
    filterWrapper: {
      marginTop: 12,
    },
  });
