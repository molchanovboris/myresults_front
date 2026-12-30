import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { useCurrentMileage } from '@/lib/hooks/use-services';
import { formatMileage, isPlanOverdue, planDistanceLabel } from '@/lib/service-plan';
import type { ApiService } from '@/lib/types';

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  field: {
    gap: 2,
  },
  label: {
    opacity: 0.6,
  },
  overdue: {
    color: '#d32f2f',
  },
  action: {
    marginTop: 8,
  },
});

export function ServicePlanDetails({ plan }: { plan: ApiService }) {
  const { mileage } = useCurrentMileage(plan.carId);
  const distance = planDistanceLabel(plan.recommendedMileage, mileage);
  const overdue = isPlanOverdue(plan.recommendedMileage, mileage);

  return (
    <View style={styles.container}>
      <ThemedText type="subtitle">{plan.title}</ThemedText>
      <View style={styles.field}>
        <ThemedText style={styles.label}>Planned mileage</ThemedText>
        <ThemedText>{plan.recommendedMileage != null ? formatMileage(plan.recommendedMileage) : '—'}</ThemedText>
        {distance ? <ThemedText style={overdue ? styles.overdue : styles.label}>{distance}</ThemedText> : null}
      </View>
      <View style={styles.field}>
        <ThemedText style={styles.label}>Notes</ThemedText>
        <ThemedText>{plan.notes || '—'}</ThemedText>
      </View>
      <AppButton
        style={styles.action}
        onPress={() =>
          router.push(`/(tabs)/main/current-car/${plan.carId}/add-service?kind=maintenance&planId=${plan.id}`)
        }>
        Mark as done
      </AppButton>
    </View>
  );
}
