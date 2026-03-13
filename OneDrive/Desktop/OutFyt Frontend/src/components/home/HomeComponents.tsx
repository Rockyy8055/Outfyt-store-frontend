import React from 'react';
import {
  Image,
  ImageBackground,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

import { useTheme } from '../../theme/ThemeProvider';
import { Text } from '../ui/Text';

import type {
  HomeBanner,
  FashionCategory,
  FeaturedStore,
  FilterChip,
  QuickActionCard,
  QuickFilterIconButton,
  QuickFilterToggle,
  RecommendedProduct,
} from '../../utils/homeMockData';

// Location bar
export type LocationBarProps = {
  title: string;
  address: string;
  onPressLocation: () => void;
  onPressProfile: () => void;
};

export const LocationBar: React.FC<LocationBarProps> = ({
  title,
  address,
  onPressLocation,
  onPressProfile,
}) => {
  const theme = useTheme();
  return (
    <View style={[styles.rowBetween, styles.blockSpacing]}>
      <TouchableOpacity style={[styles.row, { flex: 1 }]} onPress={onPressLocation}>
        <Ionicons name="location" size={18} color={theme.colors.accent} style={styles.iconRight} />
        <View style={{ flexShrink: 1 }}>
          <Text variant="label">{title}</Text>
          <Text variant="body" muted numberOfLines={1}>
            {address}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={16} color={theme.colors.text.muted} style={styles.iconLeft} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.profileBtn} onPress={onPressProfile}>
        <Ionicons name="person-circle-outline" size={32} color={theme.colors.text.muted} />
      </TouchableOpacity>
    </View>
  );
};

// Search bar
export type SearchBarProps = {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onVoicePress?: () => void;
  onCameraPress?: () => void;
};

export const MainSearchBar: React.FC<SearchBarProps> = ({
  placeholder,
  value,
  onChangeText,
  onVoicePress,
  onCameraPress,
}) => {
  const theme = useTheme();
  return (
    <View style={styles.searchWrapper}>
      <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
      <View
        style={[
          styles.row,
          styles.searchContent,
          {
            borderColor: 'rgba(255, 255, 255, 0.1)',
          },
        ]}
      >
        <Ionicons name="search" size={18} color="rgba(255, 255, 255, 0.6)" />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor="rgba(255, 255, 255, 0.4)"
          value={value}
          onChangeText={onChangeText}
          style={[styles.searchInput, { color: '#FFFFFF' }]}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
        <View style={styles.row}>
          {onCameraPress ? (
            <TouchableOpacity onPress={onCameraPress} style={styles.iconBtn}>
              <Ionicons name="camera-outline" size={18} color="rgba(255, 255, 255, 0.6)" />
            </TouchableOpacity>
          ) : null}
          {onVoicePress ? (
            <TouchableOpacity onPress={onVoicePress} style={styles.iconBtn}>
              <Ionicons name="mic-outline" size={18} color="rgba(255, 255, 255, 0.6)" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
};

// Toggle pill
export type TogglePillProps = {
  data: QuickFilterToggle;
  active: boolean;
  onToggle: (id: string) => void;
};

export const TogglePill: React.FC<TogglePillProps> = ({ data, active, onToggle }) => {
  const theme = useTheme();
  const isActive = active;
  return (
    <TouchableOpacity
      onPress={() => onToggle(data.id)}
      style={styles.togglePill}
    >
      <BlurView intensity={isActive ? 40 : 20} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.pillContent, { borderColor: isActive ? 'rgba(96, 165, 250, 0.4)' : 'rgba(255, 255, 255, 0.1)' }]}>
        <Ionicons
          name={data.icon}
          size={16}
          color={isActive ? '#60A5FA' : 'rgba(255, 255, 255, 0.7)'}
          style={styles.iconRight}
        />
        <Text
          variant="bodySm"
          style={{ color: isActive ? '#60A5FA' : '#FFFFFF' }}
        >
          {data.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// Quick filter icon button
export type QuickIconButtonProps = { data: QuickFilterIconButton; onPress: (id: string) => void };

export const QuickIconButton: React.FC<QuickIconButtonProps> = ({ data, onPress }) => {
  const theme = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.quickIconButton,
        {
          backgroundColor: theme.components.pill.background,
          borderColor: theme.components.pill.border,
        },
      ]}
      onPress={() => onPress(data.id)}
    >
      <Ionicons name={data.icon} size={18} color={theme.colors.accent} />
    </TouchableOpacity>
  );
};

// Banner card
export type BannerCardProps = { data: HomeBanner; index: number };

export const BannerCard: React.FC<BannerCardProps> = ({ data, index }) => {
  const theme = useTheme();
  return (
    <ImageBackground
      source={{ uri: data.image }}
      style={[styles.bannerCard, { marginLeft: index === 0 ? 20 : 12 }]}
      imageStyle={styles.bannerImage}
    >
      <View style={styles.bannerContent}>
        {data.badge ? (
          <View
            style={[styles.bannerBadge, { borderColor: theme.colors.border, backgroundColor: theme.components.pill.background }]}
          >
            <Text variant="bodySm" style={{ fontWeight: '700' }}>
              {data.badge}
            </Text>
          </View>
        ) : null}
        <Text variant="title">{data.title}</Text>
        <Text variant="body" muted>
          {data.subtitle}
        </Text>
      </View>
    </ImageBackground>
  );
};

// Category pill
export type CategoryPillProps = { data: FashionCategory; selected: boolean; onPress: (id: string) => void };

export const CategoryPill: React.FC<CategoryPillProps> = ({ data, selected, onPress }) => {
  const theme = useTheme();
  const isSelected = selected;
  return (
    <TouchableOpacity
      onPress={() => onPress(data.id)}
      style={styles.categoryPill}
    >
      <BlurView intensity={isSelected ? 40 : 20} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.pillContent, { borderColor: isSelected ? 'rgba(96, 165, 250, 0.4)' : 'rgba(255, 255, 255, 0.1)' }]}>
        <Ionicons
          name={data.icon}
          size={14}
          color={isSelected ? '#60A5FA' : 'rgba(255, 255, 255, 0.7)'}
          style={styles.iconRight}
        />
        <Text
          variant="bodySm"
          style={{ color: isSelected ? '#60A5FA' : '#FFFFFF' }}
        >
          {data.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// Filter chip
export type FilterChipProps = { data: FilterChip; active: boolean; onPress: (id: string) => void };

export const FilterChipPill: React.FC<FilterChipProps> = ({ data, active, onPress }) => {
  const theme = useTheme();
  const isActive = active;
  return (
    <TouchableOpacity
      onPress={() => onPress(data.id)}
      style={styles.filterChip}
    >
      <BlurView intensity={isActive ? 40 : 20} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.pillContent, { borderColor: isActive ? 'rgba(96, 165, 250, 0.4)' : 'rgba(255, 255, 255, 0.1)' }]}>
        {data.icon ? (
          <Ionicons
            name={data.icon}
            size={14}
            color={isActive ? '#60A5FA' : 'rgba(255, 255, 255, 0.7)'}
            style={styles.iconRight}
          />
        ) : null}
        <Text
          variant="bodySm"
          style={{ color: isActive ? '#60A5FA' : '#FFFFFF' }}
        >
          {data.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// Featured store card
export type FeaturedStoreCardProps = {
  data: FeaturedStore;
  onBookmarkPress: (id: string) => void;
  bookmarked: boolean;
  onPress?: (id: string) => void;
};

export const FeaturedStoreCard: React.FC<FeaturedStoreCardProps> = ({
  data,
  onBookmarkPress,
  bookmarked,
  onPress,
}) => {
  const theme = useTheme();
  const cardBody = (
    <ImageBackground source={{ uri: data.image }} style={styles.storeCard} imageStyle={styles.storeCardImage}>
      <View style={styles.storeHeaderRow}>
        {data.offerTag ? (
          <View
            style={[styles.offerTag, { backgroundColor: theme.components.pill.background, borderColor: theme.components.pill.border }]}
          >
            <Text variant="bodySm" style={{ fontWeight: '700' }}>{data.offerTag}</Text>
          </View>
        ) : null}
        <TouchableOpacity style={styles.bookmarkButton} onPress={() => onBookmarkPress(data.id)}>
          <Ionicons name={bookmarked ? 'bookmark' : 'bookmark-outline'} size={18} color={theme.colors.accent} />
        </TouchableOpacity>
      </View>
      <View style={styles.storeContent}>
        <Text variant="title">{data.name}</Text>
        <View style={styles.row}>
          <View
            style={[styles.storeRatingBadge, { backgroundColor: theme.components.pill.background, borderColor: theme.components.pill.border }]}
          >
            <Ionicons name="star" size={12} color={theme.colors.accent} />
            <Text variant="bodySm" style={{ marginLeft: 4 }}>{data.rating.toFixed(1)}</Text>
          </View>
          <Text variant="bodySm" muted>{data.distance}</Text>
        </View>
        <Text variant="bodySm" muted>{data.deliveryInfo}</Text>
      </View>
    </ImageBackground>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.storeCardWrapper}
        onPress={() => onPress(data.id)}
      >
        {cardBody}
      </TouchableOpacity>
    );
  }

  return <View style={styles.storeCardWrapper}>{cardBody}</View>;
};

// Recommended product card
export type RecommendedProductCardProps = { data: RecommendedProduct };

export const RecommendedProductCard: React.FC<RecommendedProductCardProps> = ({ data }) => {
  const theme = useTheme();
  return (
    <View style={styles.productCard}>
      <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.productCardContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
        <Image source={{ uri: data.image }} style={styles.productImage} />
        <View style={styles.productContent}>
          {data.discountLabel ? (
            <View style={styles.productBadge}>
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <Text variant="bodySm" style={{ fontWeight: '600', color: '#60A5FA' }}>{data.discountLabel}</Text>
            </View>
          ) : null}
          <Text variant="body" style={{ fontWeight: '600', color: '#FFFFFF' }} numberOfLines={2}>{data.name}</Text>
          <View style={[styles.row, { marginTop: 8 }]}> 
            <Text variant="body" style={{ color: '#FFFFFF' }}>₹{data.price.toLocaleString('en-IN')}</Text>
            {data.originalPrice ? (
              <Text variant="bodySm" style={{ marginLeft: 8, textDecorationLine: 'line-through', color: 'rgba(255, 255, 255, 0.5)' }}>
                ₹{data.originalPrice.toLocaleString('en-IN')}
              </Text>
            ) : null}
          </View>
          <View style={[styles.row, { marginTop: 8 }]}> 
            <Ionicons name="star" size={12} color="#60A5FA" />
            <Text variant="bodySm" style={{ marginLeft: 4, color: '#FFFFFF' }}>{data.rating.toFixed(1)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

// Quick action tile
export type QuickActionTileProps = { data: QuickActionCard; onPress: (id: string) => void };

export const QuickActionTile: React.FC<QuickActionTileProps> = ({ data, onPress }) => {
  const theme = useTheme();
  return (
    <TouchableOpacity
      style={styles.quickActionCard}
      onPress={() => onPress(data.id)}
    >
      <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.quickActionContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
        <Ionicons name={data.icon} size={20} color="#60A5FA" />
        <Text variant="body" style={{ fontWeight: '700', marginTop: 12, color: '#FFFFFF' }}>{data.label}</Text>
        <Text variant="bodySm" style={{ marginTop: 8, color: 'rgba(255, 255, 255, 0.6)' }} numberOfLines={2}>{data.description}</Text>
      </View>
    </TouchableOpacity>
  );
};

// Section header
export type SectionHeaderProps = { title: string; actionLabel?: string; onPressAction?: () => void };

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, actionLabel, onPressAction }) => {
  const theme = useTheme();
  return (
    <View style={[styles.rowBetween, { paddingHorizontal: 20, marginBottom: 16 }]}> 
      <Text variant="title">{title}</Text>
      {actionLabel && onPressAction ? (
        <TouchableOpacity onPress={onPressAction}>
          <Text variant="bodySm" style={{ fontWeight: '600', color: theme.colors.accent }}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

// Base styles (theme values applied inline where needed)
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  blockSpacing: { paddingHorizontal: 20, marginBottom: 24 },
  iconRight: { marginRight: 8 },
  iconLeft: { marginLeft: 8 },
  profileBtn: { marginLeft: 16 },

  searchWrapper: { marginHorizontal: 20, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  searchContent: { paddingHorizontal: 16, paddingVertical: 14 },
  searchInput: { flex: 1, marginLeft: 12, paddingVertical: 0, fontSize: 14 },
  iconBtn: { marginLeft: 12 },

  togglePill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, marginRight: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  pillContent: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14 },
  quickIconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginLeft: 12, borderWidth: 1 },

  bannerCard: { width: 260, height: 150, borderRadius: 24, overflow: 'hidden', marginRight: 12 },
  bannerImage: { borderRadius: 24 },
  bannerContent: { flex: 1, padding: 20, justifyContent: 'flex-end' },
  bannerBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, marginBottom: 12, borderWidth: 1 },

  storeCardWrapper: { borderRadius: 24, overflow: 'hidden', marginBottom: 16 },
  storeCard: { height: 220, width: '100%' },
  storeCardImage: { borderRadius: 24 },
  storeHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 18 },
  bookmarkButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  storeContent: { flex: 1, paddingHorizontal: 18, paddingBottom: 18, justifyContent: 'flex-end' },
  storeRatingBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, marginRight: 10, borderWidth: 1 },

  productCard: { flex: 1, borderRadius: 20, margin: 6, width: 160, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)' },
  productCardContent: { padding: 14, borderWidth: 1, borderRadius: 20 },
  productImage: { width: '100%', height: 120, borderRadius: 16, marginBottom: 12 },
  productContent: { flex: 1 },
  productBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, marginBottom: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(96, 165, 250, 0.2)' },

  // Added missing style keys referenced by components
  categoryPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, marginRight: 12, borderWidth: 1 },
  filterChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, marginRight: 12, borderWidth: 1 },
  offerTag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },

  quickActionCard: { width: 150, borderRadius: 22, marginHorizontal: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)' },
  quickActionContent: { padding: 16 },
});
