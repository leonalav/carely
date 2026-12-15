import type { ComponentType } from 'react';

import type { Artifact } from '../../../server/core/types';
import {
  AlertCard,
  Appointment,
  Booking,
  CaregiverOptions,
  Calendar,
  CarePlan,
  Documents,
  LiveVisit,
  Receipt,
  Spending,
  Table,
  VisitReport,
} from '@/components/artifacts/care';
import { ArtifactFrame, type RunAction } from '@/components/artifacts/frame';
import { Adherence, MedicationInfo, MedicationSchedule, RefillOrder, Stats, VitalsChart, VitalsSnapshot } from '@/components/artifacts/health';
import { T } from '@/components/text';

const RENDERERS: Record<string, ComponentType<{ a: Artifact; onAction?: RunAction }>> = {
  vitals_chart: VitalsChart,
  vitals_snapshot: VitalsSnapshot,
  stats: Stats,
  medication_schedule: MedicationSchedule,
  adherence: Adherence,
  refill_order: RefillOrder,
  medication_info: MedicationInfo,
  caregiver_options: CaregiverOptions,
  booking: Booking,
  calendar: Calendar,
  visit_report: VisitReport,
  live_visit: LiveVisit,
  appointment: Appointment,
  care_plan: CarePlan,
  spending: Spending,
  alert: AlertCard,
  documents: Documents,
  table: Table,
  receipt: Receipt,
};

/** Renders any Carely AI artifact (see docs/artifacts.md for the catalog). */
export function ArtifactView({ artifact, onAction }: { artifact: Artifact; onAction?: RunAction }) {
  const R = RENDERERS[artifact.type];
  if (R) return <R a={artifact} onAction={onAction} />;
  return (
    <ArtifactFrame artifact={artifact} onAction={onAction}>
      <T variant="labelSm">{JSON.stringify(artifact.data).slice(0, 300)}</T>
    </ArtifactFrame>
  );
}

export const ARTIFACT_TYPES = Object.keys(RENDERERS);
export type { RunAction };
