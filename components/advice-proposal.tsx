import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ServicePlanModal, type ServicePlanEditor } from '@/components/service-plan-modal';
import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { colors } from '@/constants/colors';
import { createServicePlans } from '@/features/service-records';
import { invalidateAfterService, invalidateServices } from '@/lib/hooks/use-services';
import { formatMileage } from '@/lib/service-plan';
import { useAdviceChatStore, type AdviceItem } from '@/lib/stores/use-advice-chat-store';

type AdviceProposalProps = {
  carId: string;
  messageId: string;
  items: AdviceItem[];
  plannedKeys: Set<string>;
  currentMileage: number | null;
  initiallyOpen: boolean;
};

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: colors.radius,
    borderWidth: 1,
    borderColor: colors.buttonSecondaryBorder,
    backgroundColor: colors.buttonSecondaryBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    color: colors.buttonSecondaryText,
  },
  text: {
    color: colors.buttonSecondaryText,
  },
  muted: {
    color: colors.buttonSecondaryText,
    opacity: 0.6,
    fontSize: 14,
    lineHeight: 20,
  },
  link: {
    color: colors.buttonSecondaryText,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  group: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  rowBody: {
    flex: 1,
  },
  added: {
    opacity: 0.5,
  },
  errorText: {
    color: '#ff8a80',
  },
});

function groupByMileage(items: AdviceItem[]) {
  const groups = new Map<number, AdviceItem[]>();
  for (const item of items) {
    const group = groups.get(item.recommendedMileage);
    if (group) group.push(item);
    else groups.set(item.recommendedMileage, [item]);
  }
  return [...groups.entries()];
}

/** Recurring jobs share one reason, so it is shown only at the first occurrence. */
function firstOccurrences(items: AdviceItem[]) {
  const seen = new Set<string>();
  const ids = new Set<string>();
  for (const item of items) {
    const key = item.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    ids.add(item.id);
  }
  return ids;
}

export function AdviceProposal({ carId, messageId, items, plannedKeys, currentMileage, initiallyOpen }: AdviceProposalProps) {
  const setSelected = useAdviceChatStore((state) => state.setSelected);
  const markAdded = useAdviceChatStore((state) => state.markAdded);
  const [open, setOpen] = useState<boolean | null>(null);
  const [editing, setEditing] = useState<{ itemId: string; editor: ServicePlanEditor } | null>(null);

  const isAdded = (item: AdviceItem) => item.added || plannedKeys.has(item.id);
  // An older proposal may fall behind the latest mileage.
  const mileageOf = (item: AdviceItem) => Math.max(item.recommendedMileage, currentMileage ?? 0);

  const available = items.filter((item) => !isAdded(item));
  const selected = available.filter((item) => item.selected);
  const allSelected = available.length > 0 && selected.length === available.length;
  const expanded = open ?? initiallyOpen;
  const withReason = firstOccurrences(items);

  const add = useMutation({
    mutationFn: (batch: AdviceItem[]) =>
      createServicePlans(
        carId,
        batch.map((item) => ({
          title: item.title,
          recommendedMileage: mileageOf(item),
          notes: item.reason || null,
        })),
      ),
    onSuccess: async (_result, batch) => {
      markAdded(carId, messageId, batch.map((item) => item.id));
      await invalidateServices(carId);
    },
    onError: () => {
      invalidateAfterService(carId);
    },
  });

  const edit = (item: AdviceItem) => {
    setEditing({
      itemId: item.id,
      editor: {
        initial: { title: item.title, recommendedMileage: mileageOf(item), notes: item.reason || null },
      },
    });
  };

  return (
    <View style={styles.card}>
      <Pressable
        style={styles.header}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setOpen(!expanded)}>
        <ThemedText type="defaultSemiBold" style={styles.headerTitle}>
          Proposed plan · {items.length}
        </ThemedText>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.buttonSecondaryText} />
      </Pressable>

      {expanded ? (
        <>
          {available.length > 0 ? (
            <View style={styles.header}>
              <ThemedText style={[styles.muted, styles.rowBody]}>Tap a job to adjust it</ThemedText>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setSelected(carId, messageId, available.map((item) => item.id), !allSelected)}>
                <ThemedText style={styles.link}>{allSelected ? 'Clear all' : 'Select all'}</ThemedText>
              </Pressable>
            </View>
          ) : null}

          {groupByMileage(items).map(([mileage, group]) => (
            <View key={mileage} style={styles.group}>
              <ThemedText type="defaultSemiBold" style={styles.text}>
                {formatMileage(mileage)}
              </ThemedText>
              {group.map((item) => {
                const added = isAdded(item);
                return (
                  <View key={item.id} style={[styles.row, added && styles.added]}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel={item.title}
                      accessibilityState={{ checked: added || item.selected, disabled: added }}
                      disabled={added || add.isPending}
                      hitSlop={10}
                      onPress={() => setSelected(carId, messageId, [item.id], !item.selected)}>
                      <Ionicons
                        name={added ? 'checkmark-circle' : item.selected ? 'checkbox' : 'square-outline'}
                        size={24}
                        color={colors.buttonSecondaryText}
                      />
                    </Pressable>
                    <Pressable
                      style={styles.rowBody}
                      accessibilityRole="button"
                      disabled={added || add.isPending}
                      onPress={() => edit(item)}>
                      <ThemedText style={styles.text}>{item.title}</ThemedText>
                      {added ? (
                        <ThemedText style={styles.muted}>In plan</ThemedText>
                      ) : item.reason && withReason.has(item.id) ? (
                        <ThemedText style={styles.muted}>{item.reason}</ThemedText>
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}

          {add.error ? <ThemedText style={styles.errorText}>{add.error.message}</ThemedText> : null}
          {available.length > 0 ? (
            <AppButton
              onPress={() => add.mutate(selected)}
              loading={add.isPending}
              disabled={selected.length === 0 || add.isPending}>
              {`Add to plan (${selected.length})`}
            </AppButton>
          ) : (
            <ThemedText style={styles.muted}>Everything from this proposal is in your plan.</ThemedText>
          )}
        </>
      ) : null}

      {editing ? (
        <ServicePlanModal
          carId={carId}
          editor={editing.editor}
          minMileage={currentMileage}
          onClose={() => setEditing(null)}
          onSaved={() => markAdded(carId, messageId, [editing.itemId])}
        />
      ) : null}
    </View>
  );
}
