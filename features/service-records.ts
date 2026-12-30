import { Platform } from 'react-native';

import { apiFetch } from '@/lib/api';
import type {
  CarAdviceInput,
  CarAdviceResponse,
  CompleteServiceInput,
  CreateServiceInput,
  CreateServicePlanInput,
  ServiceDetailsResponse,
  ServiceInvoiceResponse,
  ServiceListResponse,
  ServicePlanBatchResponse,
  UpdateServicePlanInput,
} from '@/lib/types';

export type ServiceInvoiceFile = {
  uri: string;
  name: string;
  mimeType: string;
};

export function fetchServices(carId: string) {
  return apiFetch<ServiceListResponse>(`/cars/${carId}/services`);
}

export function fetchService(carId: string, serviceId: string) {
  return apiFetch<ServiceDetailsResponse>(`/cars/${carId}/services/${serviceId}`);
}

export function fetchCarAdvice(carId: string, input: CarAdviceInput) {
  return apiFetch<CarAdviceResponse>(`/cars/${carId}/advice`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function createService(carId: string, input: CreateServiceInput) {
  return apiFetch<ServiceDetailsResponse>(`/cars/${carId}/services`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function createServicePlan(carId: string, input: CreateServicePlanInput) {
  return apiFetch<ServiceDetailsResponse>(`/cars/${carId}/services`, {
    method: 'POST',
    body: JSON.stringify({ ...input, status: 'planned' }),
  });
}

export function createServicePlans(carId: string, plans: CreateServicePlanInput[]) {
  return apiFetch<ServicePlanBatchResponse>(`/cars/${carId}/services/plans`, {
    method: 'POST',
    body: JSON.stringify({ plans }),
  });
}

export function updateServicePlan(carId: string, serviceId: string, input: UpdateServicePlanInput) {
  return apiFetch<ServiceDetailsResponse>(`/cars/${carId}/services/${serviceId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function completeService(carId: string, serviceId: string, input: CompleteServiceInput) {
  return apiFetch<ServiceDetailsResponse>(`/cars/${carId}/services/${serviceId}/complete`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteService(carId: string, serviceId: string) {
  return apiFetch<void>(`/cars/${carId}/services/${serviceId}`, { method: 'DELETE' });
}

export async function createServiceInvoice(carId: string, serviceId: string, file: ServiceInvoiceFile) {
  const body = new FormData();

  body.append('photo', {
    uri: file.uri,
    name: file.name,
    type: file.mimeType,
  } as unknown as Blob);

  return apiFetch<ServiceInvoiceResponse>(`/cars/${carId}/services/${serviceId}/invoices`, {
    method: 'POST',
    body,
  });
}

export function deleteServiceInvoice(carId: string, serviceId: string, invoiceId: string) {
  return apiFetch<void>(`/cars/${carId}/services/${serviceId}/invoices/${invoiceId}`, { method: 'DELETE' });
}
