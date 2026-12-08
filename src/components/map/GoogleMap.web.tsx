import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { T } from '@/i18n/T';

export function GoogleMap(props: any) {
  return (
    <View style={[styles.container, props.style]}>
      <Text style={styles.text}><T k="Mapa disponível no app nativo" /></Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e5e5e5',
  },
  text: {
    color: '#666',
    fontSize: 12,
  },
});