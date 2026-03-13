import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { SavedAddress } from '../../store/addressStore';

type QuickAction = {
  id: string;
  label: string;
  subtitle?: string;
  icon: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

type SearchResult = {
  id: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
};

type LocationSelectSheetProps = {
  visible: boolean;
  onClose: () => void;
  query: string;
  onChangeQuery: (value: string) => void;
  quickActions: QuickAction[];
  searchResults: SearchResult[];
  addresses: SavedAddress[];
  selectedAddressId?: string;
  onSelectAddress: (id: string) => void;
  onEditAddress: (id: string) => void;
  onShareAddress: (id: string) => void;
  loadingFlags: {
    isFetchingCurrentLocation: boolean;
    isReverseGeocoding: boolean;
  };
  error?: string;
};

const formatDistance = (meters?: number) => {
  if (meters == null) return undefined;
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
};

export const LocationSelectSheet: React.FC<LocationSelectSheetProps> = ({
  visible,
  onClose,
  query,
  onChangeQuery,
  quickActions,
  searchResults,
  addresses,
  selectedAddressId,
  onSelectAddress,
  onEditAddress,
  onShareAddress,
  loadingFlags,
  error,
}) => {
  const showSearchResults = query.trim().length > 0 && searchResults.length > 0;

  const derivedQuickActions = useMemo(() => {
    return quickActions.map((action) => ({
      ...action,
      loading:
        action.id === 'use-current-location'
          ? loadingFlags.isFetchingCurrentLocation || loadingFlags.isReverseGeocoding
          : action.loading,
    }));
  }, [quickActions, loadingFlags]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay} />
      </TouchableWithoutFeedback>

      <View style={styles.sheetContainer}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[styles.sheetContainerContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
          <View style={styles.grabber} />
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}>
              <Ionicons name="chevron-down" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.sheetTitle}>Select a location</Text>
            <View style={{ width: 20 }} />
          </View>

          <View style={styles.searchWrapper}>
            <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={[styles.searchWrapperContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <Ionicons name="search" size={18} color="rgba(255, 255, 255, 0.5)" />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={onChangeQuery}
                placeholder="Search for area, street name..."
                placeholderTextColor="rgba(255, 255, 255, 0.4)"
                autoCorrect={false}
                autoCapitalize="words"
              />
            </View>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.errorBannerContent, { borderColor: 'rgba(96, 165, 250, 0.2)' }]}>
                <Ionicons name="warning-outline" size={18} color="#60A5FA" />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={onClose}>
                  <Ionicons name="close" size={18} color="rgba(255, 255, 255, 0.5)" />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          <ScrollView
            style={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
          >
            <View style={styles.quickActionsStack}>
              <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={[styles.quickActionsStackContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
                {derivedQuickActions.map((action) => (
                  <TouchableOpacity
                    key={action.id}
                    style={[styles.quickActionCard, action.disabled && styles.quickActionDisabled]}
                    onPress={action.onPress}
                    disabled={action.disabled || action.loading}
                    activeOpacity={0.9}
                  >
                    <View style={[styles.quickActionIconWrap, action.id === 'use-current-location' && styles.primaryIconWrap]}>
                      <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                      {action.loading ? (
                        <ActivityIndicator size="small" color="#60A5FA" />
                      ) : (
                        <Ionicons
                          name={action.icon as any}
                          size={18}
                          color={action.id === 'use-current-location' ? '#60A5FA' : '#FFFFFF'}
                        />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.quickActionLabel}>{action.label}</Text>
                      {action.subtitle ? <Text style={styles.quickActionSubtitle}>{action.subtitle}</Text> : null}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="rgba(255, 255, 255, 0.4)" />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {showSearchResults ? (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Search results</Text>
                {searchResults.map((result) => (
                  <TouchableOpacity key={result.id} style={styles.searchResultRow} onPress={result.onPress}>
                    <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
                    <View style={[styles.searchResultRowContent, { borderColor: 'rgba(255, 255, 255, 0.08)' }]}>
                      <Ionicons name="location-outline" size={18} color="#60A5FA" style={{ marginRight: 14 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.resultTitle}>{result.title}</Text>
                        {result.subtitle ? <Text style={styles.resultSubtitle}>{result.subtitle}</Text> : null}
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="rgba(255, 255, 255, 0.4)" />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {addresses.length > 0 ? (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Saved addresses</Text>
                {addresses.map((address) => {
                  const isActive = selectedAddressId === address.id;
                  return (
                    <TouchableOpacity
                      key={address.id}
                      style={styles.addressCard}
                      onPress={() => onSelectAddress(address.id)}
                      activeOpacity={0.9}
                    >
                      <BlurView intensity={isActive ? 30 : 20} tint="dark" style={StyleSheet.absoluteFill} />
                      {isActive && (
                        <LinearGradient colors={['rgba(96, 165, 250, 0.2)', 'rgba(59, 130, 246, 0.1)']} style={StyleSheet.absoluteFill} />
                      )}
                      <View style={[styles.addressCardContent, { borderColor: isActive ? 'rgba(96, 165, 250, 0.3)' : 'rgba(255, 255, 255, 0.08)' }]}>
                        <View style={styles.addressHeader}>
                          <View style={styles.addressLabelChip}>
                            <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                            <View style={[styles.addressLabelChipContent, { borderColor: 'rgba(255, 255, 255, 0.1)' }]}>
                              <Ionicons name={labelIcon(address.label)} size={14} color="#60A5FA" />
                              <Text style={styles.addressLabelText}>{address.label}</Text>
                            </View>
                          </View>
                          <Text style={styles.addressDistance}>{formatDistance(address.distanceMeters) ?? '—'}</Text>
                        </View>
                        <Text style={styles.addressTitle}>{address.title}</Text>
                        <Text style={styles.addressSubtitle}>{address.fullAddress}</Text>
                        <Text style={styles.addressPhone}>Phone number: {address.receiverPhone}</Text>

                        <View style={styles.addressFooterRow}>
                          <View style={styles.addressActionsRow}>
                            <TouchableOpacity
                              style={styles.addressActionButton}
                              onPress={() => onEditAddress(address.id)}
                            >
                              <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                              <Ionicons name="ellipsis-horizontal" size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.addressActionButton}
                              onPress={() => onShareAddress(address.id)}
                            >
                              <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
                              <Ionicons name="share-social-outline" size={18} color="#60A5FA" />
                            </TouchableOpacity>
                          </View>
                          {isActive ? (
                            <View style={styles.activeTag}>
                              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                              <Text style={styles.activeTagText}>Default</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const labelIcon = (label: SavedAddress['label']) => {
  switch (label) {
    case 'Home':
      return 'home';
    case 'Work':
      return 'briefcase-outline';
    default:
      return 'location-outline';
  }
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 11, 26, 0.65)',
  },
  sheetContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '88%',
    overflow: 'hidden',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  sheetContainerContent: {
    paddingBottom: 24,
    borderWidth: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  grabber: {
    width: 60,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
    alignSelf: 'center',
    marginVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sheetTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  searchWrapper: {
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchWrapperContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    color: '#FFFFFF',
    fontSize: 14,
  },
  scrollContainer: {
    marginTop: 20,
  },
  quickActionsStack: {
    marginHorizontal: 20,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  quickActionsStackContent: {
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 20,
  },
  quickActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.18)',
  },
  quickActionDisabled: {
    opacity: 0.6,
  },
  quickActionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  primaryIconWrap: {
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  quickActionLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  quickActionSubtitle: {
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 4,
    fontSize: 12,
  },
  sectionContainer: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 16,
  },
  searchResultRow: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  searchResultRowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 16,
  },
  resultTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  resultSubtitle: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    backgroundColor: '#111827',
    borderRadius: 18,
  },
  emptyTitle: {
    color: '#E5E7EB',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 12,
  },
  emptySubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    maxWidth: 200,
    textAlign: 'center',
    marginTop: 6,
  },
  addressCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  addressCardContent: {
    padding: 18,
    borderWidth: 1,
    borderRadius: 20,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addressLabelChip: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  addressLabelChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 14,
  },
  addressLabelText: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  addressDistance: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
  },
  addressTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 12,
  },
  addressSubtitle: {
    color: '#CBD5F5',
    fontSize: 13,
    marginTop: 6,
  },
  addressPhone: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    marginTop: 8,
  },
  addressFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  addressActionsRow: {
    flexDirection: 'row',
  },
  addressActionButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  activeTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  activeTagText: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
  },
  errorBanner: {
    marginTop: 20,
    marginHorizontal: 20,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.2)',
  },
  errorBannerContent: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
  },
  errorText: {
    flex: 1,
    color: '#60A5FA',
    fontSize: 12,
  },
});

export default LocationSelectSheet;
