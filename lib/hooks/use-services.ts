import { useQuery } from '@tanstack/react-query';

import { fetchService, fetchServices } from '@/features/service-records';
import { useCar } from '@/lib/hooks/use-car';
import { queryClient } from '@/lib/query-client';
import { currentMileage } from '@/lib/service-plan';
import { useAppStore } from '@/lib/stores/use-app-store';

export function invalidateServices(carId: string) {
  const token = useAppStore.getState().token;
  return queryClient.invalidateQueries({ queryKey: ['services', token, carId] });
}

/** A completed service can raise the car mileage, so the car cache is refreshed too. */
export function invalidateAfterService(carId: string) {
  const token = useAppStore.getState().token;
  return Promise.all([
    invalidateServices(carId),
    queryClient.invalidateQueries({ queryKey: ['cars', token] }),
  ]);
}

export function useServices(carId: string | undefined) {
  const token = useAppStore((state) => state.token);

  return useQuery({
    queryKey: ['services', token, carId],
    queryFn: () => fetchServices(carId!),
    enabled: !!token && !!carId,
  });
}

export function useService(carId: string | undefined, serviceId: string | undefined) {
  const token = useAppStore((state) => state.token);

  return useQuery({
    queryKey: ['services', token, carId, serviceId],
    queryFn: () => fetchService(carId!, serviceId!),
    enabled: !!token && !!carId && !!serviceId,
  });
}

export function useCurrentMileage(carId: string | undefined) {
  const car = useCar(carId);
  const services = useServices(carId);

  return {
    mileage: currentMileage(car.data?.car.mileage, services.data?.latestMileage),
    isPending: car.isPending || services.isPending,
  };
}
