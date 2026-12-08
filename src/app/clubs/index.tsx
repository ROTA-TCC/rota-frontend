import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  type Club,
  type ClubFilter,
} from '@/constants/mockClubs';
import { listClubs, createClub } from '@/services/api/clubService';
import { ClubsSkeleton } from '@/components/skeleton/ClubsSkeleton';
import {
  useLeaderboardsColors,
  type LeaderboardsPalette,
} from '@/constants/leaderboardsTheme';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';
import { useFeedback } from '@/providers/FeedbackProvider';
import { resolveMediaUrl } from '@/utils/mediaUrl';

interface FilterOption {
  id: ClubFilter;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
}

const FILTERS: FilterOption[] = [
  { id: 'Todos', label: 'Todos', icon: 'tune-variant' },
  { id: 'Asfalto', label: 'Asfalto', icon: 'road-variant' },
  { id: 'Trail / Montanha', label: 'Trail / Montanha', icon: 'terrain' },
  { id: 'São Paulo', label: 'São Paulo', icon: 'map-marker-outline' },
  { id: '+500 Membros', label: '+500 Membros', icon: 'account-group-outline' },
];

const PAGE_SIZE = 50;
const MAX_PAGES = 20;
const MAX_NAME_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_LOCATION_LENGTH = 120;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function safeString(value: unknown): string {
  if (value == null) return '';
  return typeof value === 'string' ? value : String(value);
}

function safeNumber(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/** Normaliza acentos/caixa para busca e filtros. */
function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const TRAIL_KEYWORDS = [
  'trail',
  'trilha',
  'trilhas',
  'trilheiro',
  'montanha',
  'mountain',
  'serra',
  'offroad',
  'off-road',
  'natureza',
];

function inferTerrain(
  raw: Record<string, unknown>,
  name: string,
  description: string,
  location: string,
  tags: string[],
): Club['terrain'] {
  const explicitRaw = normalizeText(
    safeString(raw.terrain ?? raw.trackType ?? raw.type ?? raw.style ?? ''),
  );
  if (
    explicitRaw.includes('trail') ||
    explicitRaw.includes('trilha') ||
    explicitRaw.includes('montanha')
  ) {
    return 'Trail';
  }
  if (
    explicitRaw.includes('asfalto') ||
    explicitRaw.includes('road') ||
    explicitRaw.includes('rua')
  ) {
    return 'Asfalto';
  }

  const haystack = normalizeText([name, description, location, ...tags].join(' '));
  if (TRAIL_KEYWORDS.some((keyword) => haystack.includes(keyword))) return 'Trail';
  return 'Asfalto';
}

function deriveCity(location: string): string {
  const trimmed = location.trim();
  if (!trimmed) return '';
  return trimmed.split(',')[0]?.trim() ?? '';
}

function mapClub(raw: unknown): Club | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;

  const id = safeString(value.id ?? value.clubId).trim();
  if (!id) return null;

  const name = safeString(value.name ?? value.title).trim();
  const description = safeString(value.description ?? value.bio).trim();
  const location = safeString(
    value.location ?? value.locationLabel ?? value.city ?? '',
  ).trim();
  const tags = Array.isArray(value.tags)
    ? value.tags.map((tag) => safeString(tag).trim()).filter(Boolean)
    : [];

  const image = safeString(
    value.coverUrl ??
      value.logoUrl ??
      value.image ??
      value.imageUrl ??
      value.img ??
      value.photoUrl ??
      '',
  ).trim();

  return {
    id,
    name: name || 'Clube',
    image,
    tags,
    locationLabel: location,
    city: deriveCity(location),
    members: safeNumber(value.members ?? value.memberCount ?? value.totalMembers),
    verified: Boolean(value.verified ?? value.isVerified ?? false),
    terrain: inferTerrain(value, name, description, location, tags),
    description,
    featured: Boolean(value.featured ?? value.isFeatured ?? false),
    popular: Boolean(value.popular ?? value.isPopular ?? false),
    recommended: Boolean(value.recommended ?? value.isRecommended ?? false),
  };
}

function extractClubs(result: unknown): unknown[] {
  if (Array.isArray(result)) return result;
  if (result && typeof result === 'object') {
    const value = result as Record<string, unknown>;
    if (Array.isArray(value.data)) return value.data;
    if (Array.isArray(value.clubs)) return value.clubs;
    if (Array.isArray(value.items)) return value.items;
  }
  return [];
}

/** Busca todas as páginas disponíveis (backend limita `limit` a 50). */
async function fetchAllClubs(): Promise<Club[]> {
  const collected: unknown[] = [];
  let offset = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await listClubs(PAGE_SIZE, offset);
    const items = extractClubs(result);
    collected.push(...items);
    if (items.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  const mapped: Club[] = [];
  const seen = new Set<string>();
  for (const item of collected) {
    const club = mapClub(item);
    if (!club || seen.has(club.id)) continue;
    seen.add(club.id);
    mapped.push(club);
  }
  return mapped;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
}

function clubMatchesQuery(club: Club, query: string): boolean {
  if (!query) return true;
  const searchable = normalizeText(
    [club.name, club.locationLabel, club.city, club.description, club.terrain, ...club.tags].join(' '),
  );
  return searchable.includes(query);
}

function clubMatchesFilter(club: Club, filter: ClubFilter): boolean {
  switch (filter) {
    case 'Asfalto':
      return club.terrain === 'Asfalto';
    case 'Trail / Montanha':
      return club.terrain === 'Trail';
    case 'São Paulo': {
      const haystack = normalizeText(`${club.locationLabel} ${club.city}`);
      return haystack.includes(normalizeText('São Paulo')) || normalizeText(club.city) === 'sao paulo';
    }
    case '+500 Membros':
      return club.members > 500;
    case 'Todos':
    default:
      return true;
  }
}

/* -------------------------------------------------------------------------- */
/* Componente                                                                 */
/* -------------------------------------------------------------------------- */

export default function ClubsScreen() {
  const t = useT();
  const { toast } = useFeedback();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useLeaderboardsColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ClubFilter>('Todos');
  const [showAllClubs, setShowAllClubs] = useState(false);
  const [loading, setLoading] = useState(true);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadClubs = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllClubs();
      if (requestId !== requestIdRef.current) return;
      setClubs(list);
    } catch (e) {
      if (requestId !== requestIdRef.current) return;
      setError(errorMessage(e, 'Não foi possível carregar os clubes.'));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClubs();
    return () => {
      requestIdRef.current += 1;
    };
  }, [loadClubs]);

  const query = normalizeText(search);

  const filteredClubs = useMemo(() => {
    return clubs.filter(
      (club) => clubMatchesFilter(club, activeFilter) && clubMatchesQuery(club, query),
    );
  }, [activeFilter, clubs, query]);

  const hasActiveSearch = activeFilter !== 'Todos' || query.length > 0;
  const isFiltering = showAllClubs || hasActiveSearch;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/leaderboards');
  };

  const [createVisible, setCreateVisible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newLocation, setNewLocation] = useState('');

  const handleCreateClub = () => {
    setNewName('');
    setNewDescription('');
    setNewLocation('');
    setCreateVisible(true);
  };

  const handleCreateSubmit = async () => {
    if (creating) return;
    const name = newName.trim();
    if (!name) {
      toast.error('Informe o nome do clube.', 'Erro');
      return;
    }
    if (name.length > MAX_NAME_LENGTH) {
      toast.error(`O nome deve ter no máximo ${MAX_NAME_LENGTH} caracteres.`, 'Erro');
      return;
    }
    if (newDescription.trim().length > MAX_DESCRIPTION_LENGTH) {
      toast.error(`A descrição deve ter no máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`, 'Erro');
      return;
    }
    if (newLocation.trim().length > MAX_LOCATION_LENGTH) {
      toast.error(`A localização deve ter no máximo ${MAX_LOCATION_LENGTH} caracteres.`, 'Erro');
      return;
    }

    setCreating(true);
    try {
      await createClub({
        name,
        description: newDescription.trim() || undefined,
        location: newLocation.trim() || undefined,
      });
      setCreateVisible(false);
      setNewName('');
      setNewDescription('');
      setNewLocation('');
      toast.success('Clube criado com sucesso.', 'Sucesso');
      await loadClubs();
    } catch (e) {
      toast.error(errorMessage(e, 'Não foi possível criar o clube.'), 'Erro');
    } finally {
      setCreating(false);
    }
  };

  const handleShowAll = () => {
    setShowAllClubs(true);
    setActiveFilter('Todos');
    setSearch('');
  };

  const handleClearFilters = () => {
    setShowAllClubs(false);
    setActiveFilter('Todos');
    setSearch('');
  };

  const handleViewClub = (club: Club) => {
    router.push({ pathname: '/clubs/[id]', params: { id: club.id } });
  };

  const renderClubCard = (club: Club) => {
    const imageUrl = resolveMediaUrl(club.image);
    const membersLabel = club.members.toLocaleString('pt-BR');
    const locationLabel = club.locationLabel || club.city;

    return (
      <Pressable
        key={club.id}
        onPress={() => handleViewClub(club)}
        style={({ pressed }) => [styles.clubCard, pressed && styles.clubCardPressed]}
        accessibilityRole="button"
        accessibilityLabel={t('Ver clube {nome}', { nome: club.name })}
        testID={`clubs-card-${club.id}`}
      >
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.clubImage}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={[styles.clubImage, styles.clubImagePlaceholder]}>
            <Ionicons name="image-outline" size={22} color={colors.textSecondary} />
          </View>
        )}

        <View style={styles.clubDetails}>
          <View style={styles.clubTitleRow}>
            <Text style={styles.clubName} numberOfLines={1}>
              {club.name}
            </Text>
            {club.verified && (
              <Ionicons
                name="checkmark-circle"
                size={14}
                color={colors.accent}
                accessibilityLabel={t('Clube verificado')}
              />
            )}
          </View>

          {club.tags.length > 0 && (
            <View style={styles.clubTags}>
              {club.tags.slice(0, 3).map((tag, index) => (
                <View key={`${tag}-${index}`} style={styles.tagBadge}>
                  <Text style={styles.tagText} numberOfLines={1}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.clubMeta}>
            {!!locationLabel && (
              <>
                <Ionicons name="location-outline" size={11} color={colors.textSecondary} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {locationLabel}
                </Text>
                <Text style={styles.metaDot}>•</Text>
              </>
            )}
            <Ionicons name="people-outline" size={11} color={colors.textSecondary} />
            <Text style={styles.metaText}>{membersLabel}</Text>
          </View>

          {!!club.description && (
            <Text style={styles.clubDescription} numberOfLines={2}>
              {club.description}
            </Text>
          )}
        </View>

        <View style={styles.clubAction}>
          <Text style={styles.clubActionText}>
            <T k="Ver" />
          </Text>
        </View>
      </Pressable>
    );
  };

  const renderSection = (
    title: string,
    sectionClubs: Club[],
    onSeeAll?: () => void,
    emptyText?: string,
  ) => (
    <View key={title} style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {t(title)}
        </Text>
        {onSeeAll && sectionClubs.length > 0 && (
          <Pressable
            onPress={onSeeAll}
            hitSlop={8}
            style={styles.seeAll}
            accessibilityRole="button"
            accessibilityLabel={t('Ver todos os clubes')}
          >
            <Text style={styles.seeAllText}>
              <T k="Ver todos" />
            </Text>
            <Ionicons name="chevron-forward" size={12} color={colors.accent} />
          </Pressable>
        )}
      </View>

      <View style={styles.clubsList}>{sectionClubs.map(renderClubCard)}</View>

      {sectionClubs.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={30} color={colors.textSecondary} />
          <Text style={styles.emptyTitle}>
            <T k="Nenhum clube encontrado" />
          </Text>
          <Text style={styles.emptyText}>
            {t(
              emptyText ??
                (hasActiveSearch
                  ? 'Tente buscar por outro nome ou ajuste os filtros.'
                  : 'Nenhum clube disponível no momento. Seja o primeiro a criar um!'),
            )}
          </Text>
          {hasActiveSearch && (
            <Pressable
              onPress={handleClearFilters}
              style={styles.retryButton}
              accessibilityRole="button"
              accessibilityLabel={t('Limpar filtros')}
            >
              <Ionicons name="close-circle-outline" size={14} color={colors.accent} />
              <Text style={styles.retryButtonText}>{t('Limpar filtros')}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );

  const curatedSections = [
    {
      key: 'featured',
      title: 'Destaques da Semana',
      items: clubs.filter((club) => club.featured),
      onSeeAll: handleShowAll as (() => void) | undefined,
    },
    {
      key: 'popular',
      title: 'Populares em São Paulo',
      items: clubs.filter((club) => club.popular),
      onSeeAll: undefined,
    },
    {
      key: 'recommended',
      title: 'Recomendados para o seu pace',
      items: clubs.filter((club) => club.recommended),
      onSeeAll: undefined,
    },
  ];
  const visibleCuratedSections = curatedSections.filter((section) => section.items.length > 0);

  const errorCard = error ? (
    <View style={styles.errorState} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={30} color={colors.negative} />
      <Text style={styles.emptyTitle}>{t('Não foi possível carregar os clubes')}</Text>
      <Text style={styles.emptyText}>{error}</Text>
      <Pressable
        onPress={() => void loadClubs()}
        style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
        accessibilityRole="button"
        accessibilityLabel={t('Tentar novamente')}
        testID="clubs-error-retry"
      >
        <Ionicons name="refresh" size={14} color={colors.accent} />
        <Text style={styles.retryButtonText}>{t('Tentar novamente')}</Text>
      </Pressable>
    </View>
  ) : null;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
          accessibilityRole="button"
          accessibilityLabel={t('Voltar')}
        >
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={styles.headerTitle}>
          <T k="Explorar Clubes" />
        </Text>

        <Pressable
          onPress={handleCreateClub}
          hitSlop={8}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
          accessibilityRole="button"
          accessibilityLabel={t('Criar clube')}
          testID="clubs-create-open"
        >
          <Ionicons name="add" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 40 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ClubsSkeleton />
        ) : (
          <>
            <View style={[styles.searchBox, isSearchFocused && styles.searchBoxFocused]}>
              <Ionicons name="search" size={16} color={colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                placeholder={t('Buscar por nome, cidade ou estilo...')}
                placeholderTextColor={colors.textSecondary}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel={t('Buscar clubes')}
                testID="clubs-search"
              />
              {!!search && (
                <Pressable
                  onPress={() => setSearch('')}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('Limpar busca')}
                >
                  <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filtersScroll}
              contentContainerStyle={styles.filters}
              keyboardShouldPersistTaps="handled"
            >
              {FILTERS.map((filter) => {
                const isActive = activeFilter === filter.id;

                return (
                  <Pressable
                    key={filter.id}
                    onPress={() => setActiveFilter(filter.id)}
                    style={[styles.filterPill, isActive && styles.filterPillActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={t('Filtrar por {filtro}', { filtro: t(filter.label) })}
                  >
                    <MaterialCommunityIcons
                      name={filter.icon}
                      size={13}
                      color={isActive ? colors.accentText : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.filterPillText,
                        isActive && styles.filterPillTextActive,
                      ]}
                    >
                      {t(filter.label)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <LinearGradient
              colors={[colors.cardAlt, colors.card] as const}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.createBanner}
            >
              <View style={styles.createBannerInfo}>
                <Text style={styles.createBannerTitle}>
                  <T k="Crie o seu próprio clube" />
                </Text>
                <Text style={styles.createBannerSub}>
                  <T k="Organize treinos, crie desafios e convide a sua comunidade." />
                </Text>
              </View>

              <Pressable
                onPress={handleCreateClub}
                style={({ pressed }) => [
                  styles.createButton,
                  pressed && styles.createButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('Criar novo clube')}
              >
                <Ionicons name="add" size={14} color={colors.accentText} />
                <Text style={styles.createButtonText}>
                  <T k="Criar" />
                </Text>
              </Pressable>
            </LinearGradient>

            {errorCard}

            {(!error || clubs.length > 0) &&
              (isFiltering
                ? renderSection(
                    hasActiveSearch ? 'Resultados' : 'Todos os clubes',
                    filteredClubs,
                  )
                : visibleCuratedSections.length > 0
                  ? visibleCuratedSections.map((section) =>
                      renderSection(section.title, section.items, section.onSeeAll),
                    )
                  : renderSection(
                      'Todos os clubes',
                      clubs,
                      undefined,
                      clubs.length === 0
                        ? 'Nenhum clube disponível no momento. Seja o primeiro a criar um!'
                        : undefined,
                    ))}
          </>
        )}
      </ScrollView>

      <Modal
        visible={createVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!creating) setCreateVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                <T k="Criar clube" />
              </Text>
              <Pressable
                onPress={() => setCreateVisible(false)}
                disabled={creating}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('Fechar')}
              >
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder={t('Nome do clube')}
              placeholderTextColor={colors.textSecondary}
              value={newName}
              onChangeText={setNewName}
              maxLength={MAX_NAME_LENGTH}
              editable={!creating}
              accessibilityLabel={t('Nome do clube')}
              returnKeyType="next"
              testID="clubs-create-name"
            />
            <TextInput
              style={[styles.modalInput, styles.modalInputMultiline]}
              placeholder={t('Descrição')}
              placeholderTextColor={colors.textSecondary}
              value={newDescription}
              onChangeText={setNewDescription}
              maxLength={MAX_DESCRIPTION_LENGTH}
              editable={!creating}
              accessibilityLabel={t('Descrição')}
              multiline
              testID="clubs-create-description"
            />
            <TextInput
              style={styles.modalInput}
              placeholder={t('Localização')}
              placeholderTextColor={colors.textSecondary}
              value={newLocation}
              onChangeText={setNewLocation}
              maxLength={MAX_LOCATION_LENGTH}
              editable={!creating}
              accessibilityLabel={t('Localização')}
              returnKeyType="done"
              onSubmitEditing={() => void handleCreateSubmit()}
              testID="clubs-create-location"
            />
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalCancel, creating && styles.modalDisabled]}
                onPress={() => setCreateVisible(false)}
                disabled={creating}
                accessibilityRole="button"
                testID="clubs-create-cancel"
              >
                <Text style={styles.modalCancelText}>
                  <T k="Cancelar" />
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalSubmit,
                  (creating || !newName.trim()) && styles.modalSubmitDisabled,
                ]}
                onPress={() => void handleCreateSubmit()}
                disabled={creating || !newName.trim()}
                accessibilityRole="button"
                testID="clubs-create-submit"
              >
                <Text style={styles.modalSubmitText}>
                  {creating ? t('Criando...') : t('Criar')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: LeaderboardsPalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'flex-end',
    },
    modalCard: {
      backgroundColor: colors.card,
      padding: 20,
      paddingTop: 16,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    modalTitle: {
      color: colors.textPrimary,
      fontSize: 17,
      fontWeight: '700',
    },
    modalInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: colors.cardAlt,
      color: colors.textPrimary,
      fontSize: 14,
    },
    modalInputMultiline: {
      minHeight: 88,
      textAlignVertical: 'top',
    },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 4 },
    modalCancel: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
    modalCancelText: { color: colors.textSecondary, fontWeight: '600' },
    modalSubmit: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.accent },
    modalSubmitDisabled: { opacity: 0.5 },
    modalDisabled: { opacity: 0.5 },
    modalSubmitText: { color: colors.accentText, fontWeight: '700' },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingBottom: 14,
      backgroundColor: colors.background,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      zIndex: 5,
    },
    headerTitle: {
      color: colors.textPrimary,
      fontSize: 17,
      fontWeight: '600',
      letterSpacing: -0.3,
    },
    iconButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonPressed: {
      backgroundColor: colors.cardAlt,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    searchBox: {
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      marginBottom: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    searchBoxFocused: {
      borderColor: colors.accent,
    },
    searchInput: {
      flex: 1,
      height: '100%',
      padding: 0,
      color: colors.textPrimary,
      fontSize: 13,
    },
    filtersScroll: {
      marginBottom: 20,
      marginHorizontal: -16,
    },
    filters: {
      gap: 8,
      paddingHorizontal: 16,
      paddingBottom: 4,
    },
    filterPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    filterPillActive: {
      borderColor: colors.accent,
      backgroundColor: colors.accent,
    },
    filterPillText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '500',
    },
    filterPillTextActive: {
      color: colors.accentText,
      fontWeight: '600',
    },
    createBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      padding: 16,
      marginBottom: 24,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      overflow: 'hidden',
    },
    createBannerInfo: {
      flex: 1,
      gap: 4,
    },
    createBannerTitle: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    createBannerSub: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 15,
    },
    createButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 10,
      backgroundColor: colors.accent,
    },
    createButtonPressed: {
      opacity: 0.8,
    },
    createButtonText: {
      color: colors.accentText,
      fontSize: 12,
      fontWeight: '700',
    },
    section: {
      marginBottom: 24,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
      gap: 8,
    },
    sectionTitle: {
      flexShrink: 1,
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '600',
      letterSpacing: -0.2,
    },
    seeAll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    seeAllText: {
      color: colors.accent,
      fontSize: 12,
      fontWeight: '500',
    },
    clubsList: {
      gap: 12,
    },
    clubCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 14,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    clubCardPressed: {
      borderColor: colors.accent,
      opacity: 0.92,
    },
    clubImage: {
      width: 56,
      height: 56,
      borderRadius: 14,
      backgroundColor: colors.avatarBackground,
    },
    clubImagePlaceholder: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    clubDetails: {
      flex: 1,
      gap: 4,
    },
    clubTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    clubName: {
      flexShrink: 1,
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    clubTags: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
    },
    tagBadge: {
      paddingVertical: 2,
      paddingHorizontal: 6,
      borderRadius: 6,
      backgroundColor: colors.cardAlt,
      maxWidth: '100%',
    },
    tagText: {
      color: colors.textPrimary,
      fontSize: 10,
      fontWeight: '500',
    },
    clubMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 4,
      marginTop: 2,
    },
    metaText: {
      flexShrink: 1,
      color: colors.textSecondary,
      fontSize: 11,
    },
    metaDot: {
      color: colors.textSecondary,
      fontSize: 11,
    },
    clubDescription: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 15,
      marginTop: 2,
    },
    clubAction: {
      alignSelf: 'center',
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.cardAlt,
    },
    clubActionText: {
      color: colors.textPrimary,
      fontSize: 11,
      fontWeight: '600',
    },
    emptyState: {
      alignItems: 'center',
      gap: 8,
      paddingVertical: 32,
    },
    emptyTitle: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '600',
      textAlign: 'center',
    },
    emptyText: {
      color: colors.textSecondary,
      fontSize: 13,
      textAlign: 'center',
      paddingHorizontal: 24,
      lineHeight: 18,
    },
    errorState: {
      alignItems: 'center',
      gap: 8,
      paddingVertical: 32,
      marginBottom: 24,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    retryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 4,
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      backgroundColor: colors.cardAlt,
    },
    retryButtonPressed: {
      opacity: 0.8,
    },
    retryButtonText: {
      color: colors.accent,
      fontSize: 12,
      fontWeight: '600',
    },
  });
