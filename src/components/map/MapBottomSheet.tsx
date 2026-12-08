import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View, Text, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useMapColors, type MapPalette } from '@/constants/mapTheme';
import { useT } from '@/providers/I18nProvider';

export interface MapSheetOption {
  id: string;
  title: string;
  description?: string;
  /** Nome de ícone do MaterialCommunityIcons. */
  icon: string;
}

/** Opções do modo do mapa: chip "Rotas". */
export const MAP_MODE_OPTIONS: MapSheetOption[] = [
  {
    id: 'rotas',
    title: 'Rotas',
    description: 'Mostra as rotas sugeridas e os traçados no mapa.',
    icon: 'map-marker-path',
  },
  {
    id: 'mapa',
    title: 'Somente mapa',
    description: 'Esconde as rotas e deixa o mapa limpo, com pontos de interesse e camadas.',
    icon: 'map-marker-outline',
  },
];

interface MapBottomSheetProps {
  title?: string;
  options: MapSheetOption[];
  activeOption: string | null;
  /** Mostra um spinner no cabeçalho (ex.: calculando elevação). */
  loading?: boolean;
  onSelect: (optionId: string) => void;
  onClose: () => void;
}

export const MapBottomSheet = ({
  title,
  options,
  activeOption,
  loading = false,
  onSelect,
  onClose,
}: MapBottomSheetProps) => {
  const t = useT();
  const colors = useMapColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Modal visible={true} transparent={true} animationType="slide">
      <View style={styles.modalContainer}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
        <View style={styles.bottomSheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.headerTitle}>{title ? t(title) : t("Escolha recursos no mapa")}</Text>
            <View style={styles.headerActions}>
              {loading ? (
                <ActivityIndicator size="small" color={colors.accent} />
              ) : null}
              <TouchableOpacity
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={t("Fechar opções")}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.optionList}>
            {options.map((option) => {
              const selected = activeOption === option.id;

              return (
                <TouchableOpacity
                  key={option.id}
                  style={styles.optionItem}
                  onPress={() => onSelect(option.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={t(option.title)}
                >
                  <View style={styles.optionIcon}>
                    <MaterialCommunityIcons
                      name={
                        option.icon as React.ComponentProps<
                          typeof MaterialCommunityIcons
                        >['name']
                      }
                      size={24}
                      color={selected ? colors.accent : colors.textPrimary}
                    />
                  </View>
                  <View style={styles.optionContent}>
                    <Text style={[styles.optionTitle, selected && styles.selectedTitle]}>
                      {t(option.title)}
                    </Text>
                    {option.description ? (
                      <Text style={styles.optionDesc}>{t(option.description)}</Text>
                    ) : null}
                  </View>
                  <View style={[styles.radioBtn, selected && styles.selectedRadio]}>
                    {selected && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: MapPalette) =>
  StyleSheet.create({
    modalContainer: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.overlay,
    },
    overlay: {
      ...StyleSheet.absoluteFill,
    },
    bottomSheet: {
      backgroundColor: colors.surfaceStrong,
      borderTopLeftRadius: 12,
      borderTopRightRadius: 12,
      paddingBottom: 32,
    },
    sheetHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '800' },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    optionList: { padding: 8 },
    optionItem: { flexDirection: 'row', padding: 20, alignItems: 'flex-start' },
    optionIcon: { width: 24, marginRight: 20, alignItems: 'center' },
    optionContent: { flex: 1, marginRight: 20 },
    optionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '600', marginBottom: 6 },
    selectedTitle: { color: colors.accent },
    optionDesc: { color: colors.textSecondary, fontSize: 14, fontWeight: '500', lineHeight: 20 },
    radioBtn: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.textSecondary, justifyContent: 'center', alignItems: 'center' },
    selectedRadio: { borderColor: colors.accent },
    radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent },
  });
