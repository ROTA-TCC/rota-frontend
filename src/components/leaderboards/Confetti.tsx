import React, { forwardRef, useImperativeHandle, useRef, useEffect } from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';

export type ConfettiRef = {
  fire: () => void;
};

type ConfettiProps = {
  count ? : number;
  origin ? : { x: number;y: number };
  manualstart ? : boolean;
  fadeOut ? : boolean;
  colors ? : string[];
};

const getWindowWidth = () => {
  try { return Dimensions.get('window').width; } catch { return 390; }
};
const SCREEN_WIDTH = getWindowWidth();

export const Confetti = forwardRef < ConfettiRef,
  ConfettiProps > ((props, ref) => {
    const {
      count = 80,
        origin = { x: SCREEN_WIDTH / 2, y: -60 },
        manualstart = true,
        fadeOut = true,
        colors = ['#3B5B8E', '#FFD700', '#9ED872', '#FF453A', '#007AFF'],
    } = props;
    
    const cannonRef = useRef < ConfettiCannon | null > (null);
    
    const fire = () => {
      cannonRef.current?.start();
    };
    
    useImperativeHandle(ref, () => ({
      fire,
    }));
    
    useEffect(() => {
      if (!manualstart) {
        fire();
      }
    }, [manualstart]);
    
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <ConfettiCannon
        ref={cannonRef}
        count={count}
        origin={origin}
        autoStart={!manualstart}
        fadeOut={fadeOut}
        colors={colors}
        explosionSpeed={800}
        fallSpeed={4000}
      />
    </View>
    );
  });

Confetti.displayName = 'Confetti';