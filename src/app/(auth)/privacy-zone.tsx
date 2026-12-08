import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Image, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';

import { PrivacyHeader } from '../../components/privacy/PrivacyHeader';
import { PrivacyFooter } from '../../components/privacy/PrivacyFooter';
import { PrivacyMapContainer } from '../../components/privacy/PrivacyMapContainer';

import { updateProfile } from '@/services/api/profileService';
import { useProfileSetup } from '@/providers/ProfileSetupProvider';
import { useFeedback } from '@/providers/FeedbackProvider';

const DEFAULT_CENTER: [number, number] = [-23.55052, -46.633308];

export default function PrivacyZoneScreen() {
  const router = useRouter();
  const { toast } = useFeedback();
  const { profileData, resetProfileData } = useProfileSetup();
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [radiusMeters, setRadiusMeters] = useState(70);

  const handleComplete = async () => {
    try {
      await updateProfile({
        ...profileData,
        mapaOcultacao: {
          latitude: mapCenter[0],
          longitude: mapCenter[1],
          radiusMetres: radiusMeters,
        },
      });
      resetProfileData();
      router.replace('/(tabs)/home');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Não foi possível salvar sua zona de privacidade.',
        'Erro'
      );
    }
  };

  const requestUserLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        toast.warning('Permita a localização para centralizar o mapa na sua posição.', 'Permissão negada');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setMapCenter([location.coords.latitude, location.coords.longitude]);
    } catch {
      toast.error('Não foi possível obter sua localização.', 'Erro');
    }
  }, [toast]);

  useEffect(() => {
    requestUserLocation();
  }, [requestUserLocation]);

  return (
    <View style={styles.container}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Image
            source={require('../../../assets/images/background-blur.png')}
            style={[styles.glowImage, styles.topGlow]}
            resizeMode="cover"
          />
          <Image
            source={require('../../../assets/images/background-blur.png')}
            style={[styles.glowImage, styles.bottomGlow]}
            resizeMode="cover"
          />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          <PrivacyHeader />

          <PrivacyMapContainer
            mapCenter={mapCenter}
            zoom={14}
            onLocateUser={requestUserLocation}
            onRadiusMetersChange={setRadiusMeters}
          />

          <PrivacyFooter
            onComplete={handleComplete}
            onSkip={() => {
              resetProfileData();
              router.push('/');
            }}
          />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070707',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  glowImage: {
    position: 'absolute',
    width: 320,
    height: 320,
    opacity: 0.35,
  },
  topGlow: {
    top: -80,
    right: -80,
  },
  bottomGlow: {
    bottom: -80,
    left: -80,
    transform: [{ rotate: '180deg' }],
  },
});
