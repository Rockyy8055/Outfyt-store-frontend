export const STORE_CATEGORIES = [
  { label: 'Men', value: 'MEN' },
  { label: 'Women', value: 'WOMEN' },
  { label: 'Kids', value: 'KIDS' },
  { label: 'All', value: 'ALL' }
] as const;

export const DELIVERY_OPTIONS = [
  { label: 'Try at home', value: 'TRY_AT_HOME' },
  { label: 'Express Delivery', value: 'EXPRESS' },
  { label: 'Standard Delivery', value: 'STANDARD' }
] as const;

export const STORE_STATUSES = [
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Inactive', value: 'INACTIVE' }
] as const;
