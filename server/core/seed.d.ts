import type { Tables } from './types';
export const TABLES: string[];
export function vnAt(now: Date, dayOffset: number, hhmm: string): string;
export function vnDate(now: Date, dayOffset?: number): string;
export function buildSeed(now?: Date): Tables;
