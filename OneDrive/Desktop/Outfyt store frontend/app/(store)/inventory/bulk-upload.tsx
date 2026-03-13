import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../../src/providers/auth-provider';
import { useStoreProfile } from '../../../src/hooks/use-store-profile';
import { STORE_CATEGORIES } from '../../../src/constants/store';
import { upsertProduct } from '../../../src/services/product-service';
import type { ProductStatus, StoreCategory } from '../../../src/types';

const TEMPLATE_URL = 'https://cdn.outfyt.store/templates/bulk-upload-template.xlsx';

const EXCEL_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel'
];

const ZIP_TYPES = ['application/zip'];

type UploadPhase = 'idle' | 'validating' | 'uploading' | 'saving' | 'complete' | 'error';

type ResultRow = {
  id: string;
  name: string;
  status: 'success' | 'error';
  detail?: string;
};

type ParsedRow = {
  id: string;
  rowIndex: number;
  name: string;
  category: StoreCategory | null;
  price: number;
  offerPercentage: number | null;
  stockCount: number;
  status: ProductStatus;
  imageNames: string[];
};

type ZipFileMap = {
  original: Record<string, string>;
  lower: Record<string, string>;
  tempFiles: string[];
};

const BATCH_SIZE = 50;
const MAX_IMAGES_PER_PRODUCT = 4;
const TEMPLATE_REQUIRED_COLUMNS = ['name', 'category', 'price', 'stock_count', 'image_name'];

export default function BulkUploadProductsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: store } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });

  const [excelFile, setExcelFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [zipFile, setZipFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const knownCategories = useMemo(() => new Set(STORE_CATEGORIES.map((item) => item.value)), []);

  const phaseLabel = useMemo(() => {
    switch (phase) {
      case 'validating':
        return 'Validating Excel and images';
      case 'uploading':
        return 'Uploading images to storage';
      case 'saving':
        return 'Saving products to inventory';
      case 'complete':
        return 'Upload complete';
      case 'error':
        return 'Upload failed';
      default:
        return 'Waiting to start';
    }
  }, [phase]);

  const updateProgress = useCallback((value: number) => {
    setProgress((prev) => Math.max(prev, value));
  }, []);

  const handleDownloadTemplate = async () => {
    try {
      const supported = await Linking.canOpenURL(TEMPLATE_URL);
      if (!supported) {
        Alert.alert('Template unavailable', 'Unable to open the template link right now.');
        return;
      }
      await Linking.openURL(TEMPLATE_URL);
    } catch (error) {
      console.error(error);
      Alert.alert('Template unavailable', 'Unable to open the template link right now.');
    }
  };

  const pickExcel = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: EXCEL_TYPES,
        multiple: false,
        copyToCacheDirectory: true
      });

      if (!result.canceled && result.assets.length > 0) {
        setExcelFile(result.assets[0]);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('File selection failed', 'Could not pick the Excel file. Try again.');
    }
  };

  const pickZip = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ZIP_TYPES,
        multiple: false,
        copyToCacheDirectory: true
      });

      if (!result.canceled && result.assets.length > 0) {
        setZipFile(result.assets[0]);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('File selection failed', 'Could not pick the ZIP file. Try again.');
    }
  };

  const resetAll = () => {
    setExcelFile(null);
    setZipFile(null);
    setPhase('idle');
    setProgress(0);
    setResults([]);
    setProcessing(false);
    setErrorMessage(null);
  };

  const parseExcel = useCallback(
    async (fileUri: string): Promise<ParsedRow[]> => {
      const fileContent = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.Base64
      });

      const workbook = XLSX.read(fileContent, { type: 'base64' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) {
        throw new Error('Excel sheet is empty.');
      }

      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

      if (json.length === 0) {
        throw new Error('No rows found in the template.');
      }

      const headers = Object.keys(json[0]).map((header) => header.trim().toLowerCase());
      const missing = TEMPLATE_REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
      if (missing.length > 0) {
        throw new Error(`Missing required columns: ${missing.join(', ')}`);
      }

      const rows: ParsedRow[] = [];
      json.forEach((row, index) => {
        const rowNumber = index + 2; // account for header
        const name = String(row.name ?? '').trim();

        if (!name) {
          rows.push({
            id: `${rowNumber}`,
            rowIndex: rowNumber,
            name: '',
            category: null,
            price: 0,
            offerPercentage: null,
            stockCount: 0,
            status: 'INACTIVE',
            imageNames: [],
          });
          return;
        }

        const categoryValue = String(row.category ?? 'ALL').trim().toUpperCase();
        const category = knownCategories.has(categoryValue as StoreCategory)
          ? (categoryValue as StoreCategory)
          : 'ALL';
        const price = Number(row.price ?? 0);
        const stockCount = Number(row.stock_count ?? 0);
        const offerPercentageRaw = row.offer_percentage;
        const offerPercentage = offerPercentageRaw === '' || offerPercentageRaw === undefined ? null : Number(offerPercentageRaw);
        const statusRaw = String(row.status ?? '').trim().toUpperCase();
        const status: ProductStatus = statusRaw === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE';

        const imageNameField = String(row.image_name ?? '').trim();
        const imageNames = imageNameField
          ? imageNameField
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean)
          : [];

        rows.push({
          id: `${rowNumber}-${name}`,
          rowIndex: rowNumber,
          name,
          category,
          price,
          offerPercentage,
          stockCount,
          status,
          imageNames
        });
      });

      return rows;
    },
    [knownCategories]
  );

  const extractZip = useCallback(async (zipUri: string): Promise<ZipFileMap> => {
    const zipData = await FileSystem.readAsStringAsync(zipUri, {
      encoding: FileSystem.EncodingType.Base64
    });

    const zip = await JSZip.loadAsync(zipData, { base64: true });
    const original: Record<string, string> = {};
    const lower: Record<string, string> = {};
    const tempFiles: string[] = [];

    const entries = Object.keys(zip.files);
    if (entries.length === 0) {
      throw new Error('ZIP archive is empty.');
    }

    for (const key of entries) {
      const file = zip.files[key];
      if (file.dir) continue;

      const buffer = await file.async('base64');
      const sanitizedName = file.name.replace(/\\/g, '/');
      const tempPath = `${FileSystem.cacheDirectory}bulk-upload/${Date.now()}-${Math.random().toString(36).slice(2)}-${sanitizedName.split('/').pop()}`;
      await FileSystem.makeDirectoryAsync(tempPath.substring(0, tempPath.lastIndexOf('/')), { intermediates: true });
      await FileSystem.writeAsStringAsync(tempPath, buffer, { encoding: FileSystem.EncodingType.Base64 });
      tempFiles.push(tempPath);

      const normalized = sanitizedName.replace(/^\.\/?/, '');
      const baseName = normalized.split('/').pop() ?? normalized;

      const candidates = new Set<string>([
        sanitizedName,
        normalized,
        normalized.toLowerCase(),
        baseName,
        baseName.toLowerCase()
      ]);

      for (const candidate of candidates) {
        const keyName = candidate.replace(/^\.\/?/, '');
        if (keyName && !original[keyName]) {
          original[keyName] = tempPath;
        }
        const lowerKey = keyName.toLowerCase();
        if (lowerKey && !lower[lowerKey]) {
          lower[lowerKey] = tempPath;
        }
      }
    }

    return { original, lower, tempFiles };
  }, []);

  const resolveImageUri = useCallback((imageName: string, fileMap: ZipFileMap) => {
    const normalized = imageName.replace(/^\.\/?/, '').replace(/\\/g, '/');
    const baseName = normalized.split('/').pop() ?? normalized;

    const candidates = [
      normalized,
      baseName,
      `images/${normalized}`,
      normalized.toLowerCase(),
      baseName.toLowerCase(),
      `images/${normalized}`.toLowerCase()
    ];

    for (const candidate of candidates) {
      const trimmed = candidate.replace(/^\.\/?/, '');
      if (trimmed && fileMap.original[trimmed]) {
        return fileMap.original[trimmed];
      }
      const lowerKey = trimmed.toLowerCase();
      if (lowerKey && fileMap.lower[lowerKey]) {
        return fileMap.lower[lowerKey];
      }
    }

    throw new Error(`Missing image "${imageName}"`);
  }, []);

  const saveBatch = useCallback(
    async (storeId: string, batch: ParsedRow[], fileMap: ZipFileMap) => {
      const batchResults: ResultRow[] = [];

      for (const row of batch) {
        try {
          if (!row.name) {
            batchResults.push({
              id: row.id,
              name: `Row ${row.rowIndex}`,
              status: 'error',
              detail: 'Product name is required.'
            });
            continue;
          }

          if (!Number.isFinite(row.price) || row.price <= 0) {
            batchResults.push({
              id: row.id,
              name: row.name,
              status: 'error',
              detail: 'Price must be a positive number.'
            });
            continue;
          }

          if (!Number.isFinite(row.stockCount) || row.stockCount < 0) {
            batchResults.push({
              id: row.id,
              name: row.name,
              status: 'error',
              detail: 'Stock count must be zero or greater.'
            });
            continue;
          }

          if (
            row.offerPercentage !== null &&
            (!Number.isFinite(row.offerPercentage) || row.offerPercentage < 0 || row.offerPercentage > 100)
          ) {
            batchResults.push({
              id: row.id,
              name: row.name,
              status: 'error',
              detail: 'Offer percentage must be between 0 and 100.'
            });
            continue;
          }

          if (row.imageNames.length === 0) {
            batchResults.push({
              id: row.id,
              name: row.name,
              status: 'error',
              detail: 'At least one image is required.'
            });
            continue;
          }

          const resolvedUris: string[] = [];
          const missingImages: string[] = [];
          for (const imageName of row.imageNames.slice(0, MAX_IMAGES_PER_PRODUCT)) {
            try {
              const uri = resolveImageUri(imageName, fileMap);
              if (!resolvedUris.includes(uri)) {
                resolvedUris.push(uri);
              }
            } catch (error) {
              const message = error instanceof Error ? error.message : `Missing image "${imageName}"`;
              missingImages.push(message);
            }
          }

          if (missingImages.length > 0) {
            batchResults.push({
              id: row.id,
              name: row.name,
              status: 'error',
              detail: missingImages.join(', ')
            });
            continue;
          }

          await upsertProduct({
            store_id: storeId,
            name: row.name,
            category: row.category,
            price: row.price,
            offer_percentage: row.offerPercentage,
            stock_count: row.stockCount,
            status: row.status,
            imageUris: resolvedUris
          });

          batchResults.push({
            id: row.id,
            name: row.name,
            status: 'success',
            detail: `Imported with ${resolvedUris.length} image${resolvedUris.length > 1 ? 's' : ''}.`
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown error';
          batchResults.push({
            id: row.id,
            name: row.name,
            status: 'error',
            detail: message
          });
        }
      }

      return batchResults;
    },
    [resolveImageUri]
  );

  const handleStartUpload = useCallback(async () => {
    if (!excelFile || !zipFile) {
      Alert.alert('Select files first', 'Choose both the Excel sheet and ZIP archive to continue.');
      return;
    }

    if (!store?.id) {
      Alert.alert('Store missing', 'Unable to determine store. Try signing in again.');
      return;
    }

    setProcessing(true);
    setPhase('validating');
    setErrorMessage(null);
    setResults([]);
    updateProgress(5);

    let extractedFiles: ZipFileMap | null = null;

    try {
      if (!excelFile.uri || !zipFile.uri) {
        throw new Error('Selected files are not accessible. Try reattaching them.');
      }

      const [excelRows, zipMap] = await Promise.all([parseExcel(excelFile.uri), extractZip(zipFile.uri)]);
      extractedFiles = zipMap;

      const validRows = excelRows.filter((row) => row.name);
      const skippedRows = excelRows.length - validRows.length;
      const initialResults: ResultRow[] = skippedRows
        ? [
            {
              id: `skipped-${Date.now()}`,
              name: 'Skipped rows',
              status: 'error',
              detail: `${skippedRows} row${skippedRows > 1 ? 's were' : ' was'} skipped because the product name was missing.`
            }
          ]
        : [];

      setResults(initialResults);

      if (validRows.length === 0) {
        throw new Error('No valid rows to import. Check the sheet for required fields.');
      }

      setPhase('uploading');
      updateProgress(25);

      const batches: ParsedRow[][] = [];
      for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
        batches.push(validRows.slice(i, i + BATCH_SIZE));
      }

      let accumulatedResults: ResultRow[] = [...initialResults];

      for (let index = 0; index < batches.length; index++) {
        const batch = batches[index];
        const batchResults = await saveBatch(store.id, batch, extractedFiles);
        accumulatedResults = [...accumulatedResults, ...batchResults];
        setResults(accumulatedResults);

        const batchProgress = 25 + ((index + 1) / batches.length) * 50;
        updateProgress(batchProgress);
      }

      setPhase('saving');
      updateProgress(85);

      await queryClient.invalidateQueries({ queryKey: ['store-products', store.id] });
      setPhase('complete');
      updateProgress(100);

      const successCount = accumulatedResults.filter((row) => row.status === 'success').length;
      const errorCount = accumulatedResults.filter((row) => row.status === 'error').length;

      if (errorCount > 0) {
        setErrorMessage('Upload finished with some errors. Review the results for details.');
      } else {
        setErrorMessage(null);
      }

      Alert.alert(
        'Bulk upload finished',
        errorCount > 0
          ? `Imported ${successCount} product${successCount !== 1 ? 's' : ''}. ${errorCount} row${
              errorCount !== 1 ? 's' : ''
            } need attention.`
          : `All ${successCount} product${successCount !== 1 ? 's' : ''} were imported successfully.`
      );
    } catch (error) {
      console.error(error);
      setPhase('error');
      setErrorMessage(error instanceof Error ? error.message : 'Bulk upload failed.');
      Alert.alert('Bulk upload failed', error instanceof Error ? error.message : 'Could not complete bulk upload.');
      updateProgress(100);
    } finally {
      setProcessing(false);
      if (extractedFiles) {
        await Promise.all(
          extractedFiles.tempFiles.map((filePath) =>
            FileSystem.deleteAsync(filePath, { idempotent: true }).catch(() => undefined)
          )
        );
      }
    }
  }, [excelFile, zipFile, store?.id, parseExcel, extractZip, saveBatch, queryClient, updateProgress]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backLabel}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Bulk upload products</Text>
          <Text style={styles.subtitle}>
            Ship 100 product records in under a minute. Use the official Excel template and a ZIP archive with
            product images to keep everything in sync.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Download template</Text>
          <Text style={styles.sectionDescription}>
            Export your catalogue into the template to guarantee perfect column names. Rename image files exactly as
            referenced in the sheet.
          </Text>
          <TouchableOpacity style={styles.templateButton} onPress={handleDownloadTemplate}>
            <Text style={styles.templateButtonLabel}>Download Excel template</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Attach files</Text>
          <View style={styles.cardGrid}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Excel sheet (.xlsx)</Text>
              <Text style={styles.cardSubtitle}>Required columns: name, category, price, stock_count, image_name.</Text>
              <TouchableOpacity style={styles.cardButton} onPress={pickExcel}>
                <Text style={styles.cardButtonLabel}>{excelFile ? 'Replace Excel file' : 'Select Excel file'}</Text>
              </TouchableOpacity>
              {excelFile ? (
                <View style={styles.fileTag}>
                  <Text style={styles.fileName}>{excelFile.name}</Text>
                  <TouchableOpacity onPress={() => setExcelFile(null)}>
                    <Text style={styles.removeFile}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Images archive (.zip)</Text>
              <Text style={styles.cardSubtitle}>Include up to 4 images per product inside named folders.</Text>
              <TouchableOpacity style={styles.cardButton} onPress={pickZip}>
                <Text style={styles.cardButtonLabel}>{zipFile ? 'Replace ZIP file' : 'Select ZIP file'}</Text>
              </TouchableOpacity>
              {zipFile ? (
                <View style={styles.fileTag}>
                  <Text style={styles.fileName}>{zipFile.name}</Text>
                  <TouchableOpacity onPress={() => setZipFile(null)}>
                    <Text style={styles.removeFile}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Review & upload</Text>
          <Text style={styles.sectionDescription}>
            We will validate the Excel structure, cross-check image references, upload media to Supabase Storage, and
            then batch insert products in groups of 50.
          </Text>

          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>{phaseLabel}</Text>
              <Text style={styles.progressValue}>{Math.round(progress)}%</Text>
            </View>
            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
            </View>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.primaryButton, (!excelFile || !zipFile || processing) && styles.primaryButtonDisabled]}
              onPress={processing ? undefined : handleStartUpload}
            >
              <Text style={styles.primaryButtonText}>{processing ? 'Processing…' : 'Start upload'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={resetAll}>
              <Text style={styles.secondaryButtonText}>Reset</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upload results</Text>
          {results.length === 0 ? (
            <View style={styles.emptyResults}>
              <Text style={styles.emptyResultsTitle}>No results yet</Text>
              <Text style={styles.emptyResultsSubtitle}>
                Once you run an upload, the detailed status for every product will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.table}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.tableCell, styles.cellName]}>Product</Text>
                <Text style={[styles.tableCell, styles.cellStatus]}>Status</Text>
                <Text style={[styles.tableCell, styles.cellDetail]}>Notes</Text>
              </View>
              {results.map((row) => (
                <View key={row.id} style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.cellName]} numberOfLines={1}>
                    {row.name}
                  </Text>
                  <Text
                    style={[
                      styles.tableCell,
                      styles.cellStatus,
                      row.status === 'success' ? styles.statusSuccess : styles.statusError
                    ]}
                  >
                    {row.status === 'success' ? 'Imported' : 'Failed'}
                  </Text>
                  <Text style={[styles.tableCell, styles.cellDetail]} numberOfLines={2}>
                    {row.detail ?? '—'}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f2f5f8'
  },
  container: {
    padding: 24,
    paddingBottom: 120,
    gap: 32
  },
  header: {
    gap: 12
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#e6ecf5'
  },
  backLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1f36'
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0b172a'
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#475569'
  },
  section: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 20,
    shadowColor: '#0b172a',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
    gap: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0b172a'
  },
  sectionDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: '#475569'
  },
  templateButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#1a73e8',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12
  },
  templateButtonLabel: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600'
  },
  cardGrid: {
    flexDirection: 'column',
    gap: 16
  },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    padding: 18,
    gap: 12,
    backgroundColor: '#f8fafc'
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a'
  },
  cardSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: '#475569'
  },
  cardButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#0f172a',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12
  },
  cardButtonLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600'
  },
  fileTag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#e8f0fe'
  },
  fileName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    marginRight: 12
  },
  removeFile: {
    fontSize: 13,
    fontWeight: '600',
    color: '#d946ef'
  },
  progressCard: {
    borderWidth: 1,
    borderColor: '#dce3ed',
    borderRadius: 16,
    padding: 18,
    gap: 12,
    backgroundColor: '#f8fafc'
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569'
  },
  progressValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0b172a'
  },
  progressBarTrack: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0'
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#1a73e8'
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#1a73e8',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center'
  },
  primaryButtonDisabled: {
    opacity: 0.6
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700'
  },
  secondaryButton: {
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d0d7e2',
    backgroundColor: '#ffffff'
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569'
  },
  emptyResults: {
    borderWidth: 1,
    borderColor: '#d0d7e2',
    borderStyle: 'dashed',
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    gap: 8,
    alignItems: 'center'
  },
  emptyResultsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0b172a'
  },
  emptyResultsSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: '#475569',
    textAlign: 'center'
  },
  table: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#d9e2ef'
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    gap: 12
  },
  tableHeader: {
    backgroundColor: '#eef2ff'
  },
  tableCell: {
    fontSize: 13,
    color: '#334155'
  },
  cellName: {
    flex: 0.5,
    fontWeight: '600'
  },
  cellStatus: {
    flex: 0.2,
    fontWeight: '700'
  },
  cellDetail: {
    flex: 0.3
  },
  statusSuccess: {
    color: '#16a34a'
  },
  statusError: {
    color: '#dc2626'
  }
});
