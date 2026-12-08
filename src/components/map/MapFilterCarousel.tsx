import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useMapColors, type MapPalette } from '@/constants/mapTheme';
import { MAP_FILTER_LABELS, type MapFilterId } from '@/utils/mapFilters';

export interface MapFilterChip {
  id: MapFilterId;
  label: string;
  /** Filtro com opção escolhida (ou modo diferente do padrão). */
  active?: boolean;
}

const DEFAULT_CHIPS: MapFilterChip[] = (
  ['rotas', 'extensao', 'dificuldade', 'elevacao'] as const
).map((id, index) => ({
  id,
  label: MAP_FILTER_LABELS[id],
  active: index === 0,
}));

interface MapFilterCarouselProps {
  chips?: MapFilterChip[];
  onFilterPress?: (filter: MapFilterId) => void;
}

export const MapFilterCarousel = ({
  chips = DEFAULT_CHIPS,
  onFilterPress,
}: MapFilterCarouselProps) => {
  const colors = useMapColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.carousel}>
      {chips.map((chip) => (
        <TouchableOpacity
          key={chip.id}
          style={[styles.chip, chip.active && styles.activeChip]}
          onPress={() => onFilterPress?.(chip.id)}
          accessibilityRole="button"
          accessibilityLabel={chip.label}
        >
          <Text style={[styles.chipText, chip.active && styles.activeChipText]}>
            {chip.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const createStyles = (colors: MapPalette) =>
  StyleSheet.create({
    carousel: {
      paddingHorizontal: 16,
    },
    chip: {
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      marginRight: 8,
      borderWidth: 1.5,
      borderColor: 'transparent',
      flexDirection: 'row',
      alignItems: 'center',
    },
    activeChip: {
      borderColor: colors.accent,
    },
    chipText: {
      color: colors.textPrimary,
      fontSize: 13.5,
      fontWeight: '700',
    },
    activeChipText: {
      color: colors.accent,
    },
  });
