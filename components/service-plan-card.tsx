import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Swipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ThemedText } from '@/components/themed-text';
import { colors } from '@/constants/colors';
import { formatMileage, isPlanOverdue, planDistanceLabel } from '@/lib/service-plan';
import type { ApiServiceSummary } from '@/lib/types';

const MAX_TAP_MOVE = 10;
const SWIPE_THRESHOLD = 60;
const ACCESSIBILITY_ACTIONS = [
  { name: 'edit', label: 'Edit' },
  { name: 'delete', label: 'Delete' },
];

type ServicePlanCardProps = {
  plan: ApiServiceSummary;
  currentMileage: number | null;
  disabled?: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const styles = StyleSheet.create({
  card: {
    gap: 4,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: colors.radius,
    borderWidth: 1,
    borderColor: colors.buttonSecondaryBorder,
    backgroundColor: colors.buttonSecondaryBackground,
  },
  title: {
    color: colors.buttonSecondaryText,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  mileage: {
    color: colors.buttonSecondaryText,
    opacity: 0.7,
  },
  distance: {
    color: colors.buttonSecondaryText,
  },
  overdue: {
    color: '#ff8a80',
  },
  disabled: {
    opacity: 0.5,
  },
  swipeHint: {
    width: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: colors.radius,
  },
  editHint: {
    marginRight: 8,
    backgroundColor: colors.cardBackground,
  },
  deleteHint: {
    marginLeft: 8,
    backgroundColor: '#d32f2f',
  },
  swipeHintText: {
    color: colors.buttonText,
  },
});

export function ServicePlanCard({
  plan,
  currentMileage,
  disabled = false,
  onOpen,
  onEdit,
  onDelete,
}: ServicePlanCardProps) {
  const swipeable = useRef<SwipeableMethods | null>(null);
  const touchStartX = useRef(0);
  const distance = planDistanceLabel(plan.recommendedMileage, currentMileage);
  const overdue = isPlanOverdue(plan.recommendedMileage, currentMileage);

  return (
    <Swipeable
      ref={swipeable}
      enabled={!disabled}
      leftThreshold={SWIPE_THRESHOLD}
      rightThreshold={SWIPE_THRESHOLD}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableWillOpen={(direction) => {
        swipeable.current?.close();
        if (direction === SwipeDirection.RIGHT) onEdit();
        else onDelete();
      }}
      renderLeftActions={() => (
        <View style={[styles.swipeHint, styles.editHint]}>
          <ThemedText style={styles.swipeHintText}>Edit</ThemedText>
        </View>
      )}
      renderRightActions={() => (
        <View style={[styles.swipeHint, styles.deleteHint]}>
          <ThemedText style={styles.swipeHintText}>Delete</ThemedText>
        </View>
      )}>
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        accessibilityActions={ACCESSIBILITY_ACTIONS}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'edit') onEdit();
          if (event.nativeEvent.actionName === 'delete') onDelete();
        }}
        onPressIn={(event) => {
          touchStartX.current = event.nativeEvent.pageX;
        }}
        onPress={(event) => {
          if (Math.abs(event.nativeEvent.pageX - touchStartX.current) > MAX_TAP_MOVE) return;
          onOpen();
        }}
        style={[styles.card, disabled && styles.disabled]}>
        <ThemedText type="defaultSemiBold" style={styles.title}>
          {plan.title}
        </ThemedText>
        <View style={styles.details}>
          {plan.recommendedMileage != null ? (
            <ThemedText style={styles.mileage}>{formatMileage(plan.recommendedMileage)}</ThemedText>
          ) : null}
          {distance ? (
            <ThemedText style={overdue ? styles.overdue : styles.distance}>{distance}</ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Swipeable>
  );
}
