import type { Built, CoreCtx, CoreDb } from './types';
export const ACTIONS: Record<string, (db: CoreDb, ctx: CoreCtx, payload: any) => Built>;
export function runAction(db: CoreDb, ctx: CoreCtx, intent: string, payload?: any): Built;
