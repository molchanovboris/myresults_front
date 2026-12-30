import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card } from 'react-native-paper';

import { ServicePlanList } from '@/components/service-plan-list';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { SegmentedTabs } from '@/components/ui/segmented-tabs';
import { apiAssetUrl } from '@/lib/api';
import { useCar } from '@/lib/hooks/use-car';
import { useServices } from '@/lib/hooks/use-services';
import { currentMileage, formatMileage, plannedServices } from '@/lib/service-plan';

type ServiceTab = 'plan' | 'history';

const TABS: readonly { value: ServiceTab; label: string }[] = [
  { value: 'plan', label: 'Plan' },
  { value: 'history', label: 'History' },
];

export default function CurrentCarServiceScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const carId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [tab, setTab] = useState<ServiceTab>('plan');
  const { data, isPending, isError, error } = useServices(carId);
  const { data: carData, isPending: carPending, error: carError } = useCar(carId);
  const services = data?.services ?? [];
  const serviceRecords = services.filter((record) => record.status === 'completed');
  const mileage = currentMileage(carData?.car.mileage, data?.latestMileage);
  const imageUrl = carData?.image?.url;

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {imageUrl ? (
          <Image key={imageUrl} source={{ uri: apiAssetUrl(imageUrl) }} style={styles.photo} contentFit="cover" />
        ) : carData ? (
          <View style={[styles.photo, styles.photoPlaceholder]}>
            <ThemedText style={styles.muted}>No photo</ThemedText>
          </View>
        ) : null}
        <ScreenTitle>Service</ScreenTitle>
        <ThemedText style={styles.subtitle}>
          Mileage: {mileage != null ? formatMileage(mileage) : '—'}
        </ThemedText>

        <SegmentedTabs value={tab} options={TABS} onChange={setTab} />

        {isPending ? <ThemedText style={styles.empty}>Loading services…</ThemedText> : null}
        {isError ? <ThemedText style={styles.errorText}>{error?.message ?? 'Could not load services'}</ThemedText> : null}

        {tab === 'plan' && carError ? <ThemedText style={styles.errorText}>{carError.message}</ThemedText> : null}
        {tab === 'plan' && carId && data && !carPending ? (
          <ServicePlanList carId={carId} plans={plannedServices(services)} currentMileage={mileage} />
        ) : null}

        {tab === 'history' ? (
          <>
            <ThemedText style={styles.subtitle}>
              Total: {data != null ? data.totalCost.toLocaleString('en-US') : '—'}
            </ThemedText>

            <View style={styles.addRow}>
              <AppButton
                icon="plus"
                onPress={() => router.push(`/(tabs)/main/current-car/${carId}/add-service?kind=maintenance`)}
                style={styles.addButton}>
                Service
              </AppButton>
              <AppButton
                icon="plus"
                onPress={() => router.push(`/(tabs)/main/current-car/${carId}/add-service?kind=repair`)}
                style={styles.addButton}>
                Repair
              </AppButton>
            </View>

            {!isPending && !isError && serviceRecords.length === 0 ? (
              <ThemedText style={styles.empty}>Пока нет записей. Нажмите Service или Repair, чтобы добавить.</ThemedText>
            ) : null}
            {serviceRecords.length > 0 ? (
              <View style={styles.list}>
                {serviceRecords.map((record) => (
                  <Card
                    key={record.id}
                    mode="outlined"
                    style={styles.card}
                    onPress={() => router.push(`/(tabs)/main/current-car/${carId}/service-record/${record.id}`)}>
                    <Card.Content>
                      <ThemedText type="defaultSemiBold">{record.title}</ThemedText>
                      {record.mileage != null ? (
                        <ThemedText style={styles.cardDescription}>
                          {record.mileage.toLocaleString('en-US')} km
                        </ThemedText>
                      ) : null}
                      {record.cost != null ? (
                        <ThemedText style={styles.cardDescription}>{record.cost.toLocaleString('en-US')}</ThemedText>
                      ) : null}
                    </Card.Content>
                  </Card>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    padding: 24,
    gap: 12,
    paddingBottom: 40,
  },
  subtitle: {
    opacity: 0.7,
  },
  addRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addButton: {
    flex: 1,
  },
  empty: {
    opacity: 0.65,
    marginTop: 8,
  },
  list: {
    gap: 12,
    marginTop: 8,
  },
  card: {
    width: '100%',
  },
  cardDescription: {
    marginTop: 8,
    opacity: 0.85,
  },
  errorText: {
    color: '#d32f2f',
  },
  photo: {
    top: 20,
    left: 90,
    width: 550,
    height: 200,
    borderRadius: 12,
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(127, 127, 127, 0.15)',
  },
  muted: {
    opacity: 0.7,
  },
});
