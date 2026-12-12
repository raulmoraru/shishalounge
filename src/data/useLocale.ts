'use client';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { CV, UI } from './cvData';

/** CV content in the visitor's language. */
export const useCV = () => CV[usePortfolioStore((s) => s.locale)];
/** UI strings in the visitor's language. */
export const useT = () => UI[usePortfolioStore((s) => s.locale)];
