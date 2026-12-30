import type { ApiServiceSummary } from '@/lib/types';

export const MAX_PLAN_MILEAGE = 10_000_000;
export const MAX_PLAN_TITLE_LENGTH = 200;
export const MAX_PLAN_NOTES_LENGTH = 1000;

export type ServicePlanValues = {
  title: string;
  recommendedMileage: number;
  notes: string | null;
};

/** Same rule as the backend: a job may repeat, so duplicates are matched by title and mileage. */
export function planKey(title: string, mileage: number | null) {
  return `${title.trim().toLowerCase()}|${mileage ?? ''}`;
}

export function formatMileage(mileage: number) {
  return `${mileage.toLocaleString('en-US')} km`;
}

/** Same rule as the backend: the higher of the car mileage and the latest completed service. */
export function currentMileage(carMileage: number | null | undefined, latestMileage: number | null | undefined) {
  if (carMileage == null) return latestMileage ?? null;
  if (latestMileage == null) return carMileage;
  return Math.max(carMileage, latestMileage);
}

export function isPlanOverdue(planned: number | null, current: number | null) {
  return planned != null && current != null && planned < current;
}

export function planDistanceLabel(planned: number | null, current: number | null) {
  if (planned == null || current == null) return null;
  const distance = planned - current;
  if (distance === 0) return 'Due now';
  return distance > 0 ? `In ${formatMileage(distance)}` : `Overdue by ${formatMileage(-distance)}`;
}

export function plannedServices(services: ApiServiceSummary[]) {
  return services
    .filter((service) => service.status === 'planned')
    .sort((a, b) => (a.recommendedMileage ?? MAX_PLAN_MILEAGE) - (b.recommendedMileage ?? MAX_PLAN_MILEAGE));
}
