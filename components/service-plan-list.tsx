import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ServicePlanCard } from '@/components/service-plan-card';
import { ServicePlanModal, type ServicePlanEditor } from '@/components/service-plan-modal';
import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { deleteService } from '@/features/service-records';
import { invalidateServices } from '@/lib/hooks/use-services';
import type { ApiServiceSummary } from '@/lib/types';

type ServicePlanListProps = {
  carId: string;
  plans: ApiServiceSummary[];
  currentMileage: number | null;
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  action: {
    flex: 1,
  },
  list: {
    gap: 12,
    marginTop: 8,
  },
  hint: {
    opacity: 0.65,
  },
  errorText: {
    color: '#d32f2f',
  },
});

function editorFor(plan: ApiServiceSummary): ServicePlanEditor {
  return {
    planId: plan.id,
    initial: {
      title: plan.title,
      recommendedMileage: plan.recommendedMileage ?? undefined,
      notes: plan.notes ?? null,
    },
  };
}

export function ServicePlanList({ carId, plans, currentMileage }: ServicePlanListProps) {
  const [editor, setEditor] = useState<ServicePlanEditor | null>(null);
  const noMileage = currentMileage == null;
  const remove = useMutation({
    mutationFn: (planId: string) => deleteService(carId, planId),
    onSuccess: () => invalidateServices(carId),
  });

  const confirmDelete = (plan: ApiServiceSummary) => {
    Alert.alert('Delete plan', `Delete ${plan.title}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => remove.mutate(plan.id),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <AppButton icon="plus" onPress={() => setEditor({})} disabled={noMileage} style={styles.action}>
          Add
        </AppButton>
        <AppButton
          variant="secondary"
          onPress={() => router.push(`/(tabs)/main/current-car/${carId}/advice`)}
          disabled={noMileage}
          style={styles.action}>
          Advice
        </AppButton>
      </View>

      {noMileage ? (
        <ThemedText style={styles.hint}>Set the current mileage of the car to plan maintenance.</ThemedText>
      ) : null}
      {!noMileage && plans.length === 0 ? (
        <ThemedText style={styles.hint}>
          Nothing planned yet. Tap Add to plan maintenance or Advice to get recommendations.
        </ThemedText>
      ) : null}

      {remove.error ? <ThemedText style={styles.errorText}>{remove.error.message}</ThemedText> : null}

      {plans.length > 0 ? (
        <View style={styles.list}>
          {plans.map((plan) => (
            <ServicePlanCard
              key={plan.id}
              plan={plan}
              currentMileage={currentMileage}
              disabled={remove.isPending && remove.variables === plan.id}
              onOpen={() => router.push(`/(tabs)/main/current-car/${carId}/service-record/${plan.id}`)}
              onEdit={() => setEditor(editorFor(plan))}
              onDelete={() => confirmDelete(plan)}
            />
          ))}
          <ThemedText style={styles.hint}>Swipe a card right to edit or left to delete.</ThemedText>
        </View>
      ) : null}

      {editor ? (
        <ServicePlanModal
          carId={carId}
          editor={editor}
          minMileage={currentMileage}
          onClose={() => setEditor(null)}
        />
      ) : null}
    </View>
  );
}
