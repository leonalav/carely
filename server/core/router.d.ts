import type { Artifact, CoreCtx, CoreDb } from './types';
export function plan(text: string, db: CoreDb): { type: string; params: any }[];
export function answerOffline(db: CoreDb, ctx: CoreCtx, text: string): { text: string; artifacts: Artifact[] };
