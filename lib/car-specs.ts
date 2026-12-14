import type { DriveType, EngineType, Transmission } from '@/lib/types';

type Option<T extends string> = {
  value: T;
  label: string;
};

export const engineTypeOptions: readonly Option<EngineType>[] = [
  { value: 'gasoline', label: 'Gasoline' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'electric', label: 'Electric' },
];

export const transmissionOptions: readonly Option<Transmission>[] = [
  { value: 'automatic', label: 'Automatic' },
  { value: 'robot', label: 'Robot' },
  { value: 'cvt', label: 'CVT' },
  { value: 'manual', label: 'Manual' },
];

export const driveOptions: readonly Option<DriveType>[] = [
  { value: 'rear', label: 'Rear' },
  { value: 'front', label: 'Front' },
  { value: 'awd', label: 'AWD' },
];

export function optionLabel<T extends string>(options: readonly Option<T>[], value: T | null | undefined) {
  if (value == null) return null;
  return options.find((option) => option.value === value)?.label ?? value;
}
