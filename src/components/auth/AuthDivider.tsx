import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuthTheme, type AuthTheme } from '@/constants/authTheme';
import { useT } from '@/providers/I18nProvider';

interface AuthDividerProps {
  label?: string;
}

export function AuthDivider({ label }: AuthDividerProps) {
  const t = useT();
  const theme = useAuthTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <View style={styles.line} />
      <Text style={styles.label}>{label ?? t("ou")}</Text>
      <View style={styles.line} />
    </View>
  );
}

const createStyles = (theme: AuthTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: 16,
    },
    line: {
      flex: 1,
      height: 1,
      backgroundColor: theme.border,
    },
    label: {
      marginHorizontal: 12,
      fontSize: 13,
      color: theme.textMuted,
    },
  });
