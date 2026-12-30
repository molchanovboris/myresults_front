import { useMutation } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ScreenTitle } from '@/components/ui/screen-title';
import { colors } from '@/constants/colors';
import { deleteCar } from '@/features/cars';
import { apiAssetUrl } from '@/lib/api';
import { useCars } from '@/lib/hooks/use-cars';
import { queryClient } from '@/lib/query-client';
import { useAppStore } from '@/lib/stores/use-app-store';
import type { CarListItem, CarListResponse } from '@/lib/types';

const MAX_TAP_MOVE = 10;

function carLabel(car: CarListItem) {
  const name = `${car.make} ${car.model}`;
  return car.year != null ? `${name} · ${car.year}` : name;
}

export default function HomeScreen() {
  const { data, isPending, isError, error } = useCars();
  const cars = data?.cars ?? [];
  const touchStartX = useRef(0);
  const removeCar = useMutation({
    mutationFn: (carId: string) => deleteCar(carId),
    onSuccess: (_result, carId) => {
      const token = useAppStore.getState().token;
      queryClient.setQueryData<CarListResponse>(['cars', token], (current) =>
        current ? { cars: current.cars.filter((item) => item.id !== carId) } : current
      );
      queryClient.removeQueries({ queryKey: ['cars', token, carId] });
    },
  });

  const confirmDelete = (car: CarListItem) => {
    Alert.alert('Delete car', `Delete ${carLabel(car)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => removeCar.mutate(car.id),
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenTitle>My cars</ScreenTitle>
        {isPending ? <ThemedText style={styles.emptyText}>Loading cars…</ThemedText> : null}
        {isError ? (
          <ThemedText style={styles.errorText}>{error?.message ?? 'Could not load cars'}</ThemedText>
        ) : null}
        {!isPending && !isError && cars.length === 0 ? (
          <ThemedText style={styles.emptyText}>No cars yet.</ThemedText>
        ) : null}
        {removeCar.error ? <ThemedText style={styles.errorText}>{removeCar.error.message}</ThemedText> : null}
        {cars.map((car) => (
          <Swipeable
            key={car.id}
            overshootRight={true}
            renderRightActions={() => (
              <Pressable
                onPress={() => confirmDelete(car)}
                disabled={removeCar.isPending}
                style={styles.deleteAction}>
                <ThemedText style={styles.deleteText}>Delete</ThemedText>
              </Pressable>
            )}>
            <Pressable
              onPressIn={(event) => {
                touchStartX.current = event.nativeEvent.pageX;
              }}
              onPress={(event) => {
                if (Math.abs(event.nativeEvent.pageX - touchStartX.current) > MAX_TAP_MOVE) return;
                router.push(`/(tabs)/main/current-car/${car.id}`);
              }}
              style={styles.item}>
              <View style={styles.itemHeader}>
                <ThemedText type="defaultSemiBold" style={styles.itemName}>
                  {car.make} {car.model}
                </ThemedText>
                {car.year != null ? <ThemedText style={styles.itemYear}>{car.year}</ThemedText> : null}
              </View>
              {car.image ? (
                <Image
                  source={{ uri: apiAssetUrl(car.image.url) }}
                  style={styles.carImage}
                  contentFit="contain"
                />
              ) : (
                <View style={styles.carImage} />
              )}
            </Pressable>
          </Swipeable>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingTop: 24,
    padding: 24,
    gap: 12,
  },
  item: {
    overflow: 'hidden',
    borderRadius: colors.radius,
    borderWidth: 1,
    borderColor: colors.buttonSecondaryBorder,
    backgroundColor: colors.buttonSecondaryBackground,
  },
  itemHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 2,
  },
  itemName: {
    fontSize: 18,
  },
  itemYear: {
    opacity: 0.7,
  },
  carImage: {
    width: '100%',
    height: 200,
  },
  deleteAction: {
    width: 88,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: colors.radius,
    backgroundColor: '#d32f2f',
  },
  deleteText: {
    color: '#FFFFFF',
  },
  emptyText: {
    opacity: 0.7,
  },
  errorText: {
    color: '#d32f2f',
  },
});
