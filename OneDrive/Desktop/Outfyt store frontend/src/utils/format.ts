import { format } from 'date-fns';

export function formatCurrency(value: number | null | undefined, currency: string = 'INR'): string {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatDateTime(value: string | Date | null | undefined, pattern = 'dd MMM yyyy, hh:mm a') {
  if (!value) {
    return '-';
  }
  const date = value instanceof Date ? value : new Date(value);
  return format(date, pattern);
}
