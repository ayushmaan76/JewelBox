import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

const PURITY_LABELS: Record<string, string> = {
  K24: '24K',
  K22: '22K',
  K18: '18K',
  K14: '14K',
  S925: '925',
  S999: '999',
  OTHER: 'Other',
};

export function formatPurity(purity: string) {
  return PURITY_LABELS[purity] ?? purity;
}

export function getMetalRate(
  rates: { gold24k: number; gold22k: number; gold18k: number; silver: number; platinum: number },
  metalType: string,
  purity: string,
) {
  if (metalType === 'GOLD') {
    if (purity === 'K24') return Number(rates.gold24k);
    if (purity === 'K22') return Number(rates.gold22k);
    if (purity === 'K18') return Number(rates.gold18k);
    if (purity === 'K14') return Number(rates.gold18k) * 0.85;
  }
  if (metalType === 'SILVER') return Number(rates.silver);
  if (metalType === 'PLATINUM') return Number(rates.platinum);
  return 0;
}
