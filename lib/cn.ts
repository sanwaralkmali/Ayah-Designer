import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * `cn(...inputs)` — combine class names with Tailwind-aware deduplication.
 * Standard shadcn-style helper. Used in every component that takes a `className` prop.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
