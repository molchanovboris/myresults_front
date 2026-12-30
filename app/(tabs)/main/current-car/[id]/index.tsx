import { useTheme } from '@react-navigation/native';
import { useMutation } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Link, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useLayoutEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { CarDetailsModal, type CarDetailsDraft } from '@/components/car-details-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Spec } from '@/components/ui/spec';
import { colors } from '@/constants/colors';
import { driveOptions, engineTypeOptions, optionLabel, transmissionOptions } from '@/lib/car-specs';
import { apiAssetUrl } from '@/lib/api';
import { updateCar } from '@/features/cars';
import { useCar } from '@/lib/hooks/use-car';
import { queryClient } from '@/lib/query-client';
import { useAppStore } from '@/lib/stores/use-app-store';
import type { CarDetailsResponse } from '@/lib/types';

function Field({
  label,
  value,
  style,
}: {
  label: string;
  value: string | number | null;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.field, style]}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      <ThemedText type="subtitle">{value ?? '—'}</ThemedText>
    </View>
  );
}

export default function CurrentCarHubScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { data, isPending, isError, error } = useCar(id);
  const car = data?.car;
  const imageUrl = data?.image?.url;
  const [editor, setEditor] = useState<CarDetailsDraft | null>(null);

  const saveCar = useMutation({
    mutationFn: (draft: CarDetailsDraft) =>
      updateCar(id!, {
        color: draft.color.trim() ? draft.color.trim() : null,
        mileage: Number(draft.mileage),
      }),
    onSuccess: (updated) => {
      const token = useAppStore.getState().token;
      queryClient.setQueryData<CarDetailsResponse>(['cars', token, id], (current) => ({
        car: updated.car,
        image: updated.image !== undefined ? updated.image : (current?.image ?? null),
      }));
      queryClient.invalidateQueries({ queryKey: ['cars', token], exact: true });
      setEditor(null);
    },
  });

  const actions = useRef({ openEdit: () => { } });
  actions.current.openEdit = () => {
    if (!car || saveCar.isPending) return;
    saveCar.reset();
    setEditor({
      color: car.color ?? '',
      mileage: car.mileage != null ? String(car.mileage) : '',
    });
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => actions.current.openEdit()}
          disabled={saveCar.isPending || !car}
          style={styles.headerButton}>
          <Text style={{ color: theme.colors.primary, fontSize: 17 }}>
            {saveCar.isPending ? 'Saving…' : 'Edit'}
          </Text>
        </Pressable>
      ),
    });
  }, [navigation, car, saveCar.isPending, theme.colors.primary]);

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {isPending ? <ThemedText style={styles.muted}>Loading car…</ThemedText> : null}
        {isError ? (
          <ThemedText style={styles.errorText}>{error?.message ?? 'Could not load car'}</ThemedText>
        ) : null}
        {car ? (
          <>
            <View style={styles.photoBlock}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open service"
                onPress={() => router.push(`/(tabs)/main/current-car/${id}/service`)}
                style={({ pressed }) => [styles.photoButton, pressed && styles.photoPressed]}>
                {imageUrl ? (
                  <Image key={imageUrl} source={{ uri: apiAssetUrl(imageUrl) }} style={styles.photo} contentFit="cover" />
                ) : (
                  <View style={[styles.photo, styles.photoPlaceholder]}>
                    <ThemedText style={styles.muted}>No photo</ThemedText>
                  </View>
                )}
              </Pressable>
              <ThemedText style={styles.photoHint}>Нажмите на машину, чтобы открыть сервис</ThemedText>
            </View>
            <View style={styles.specs}>
              <Spec
                style={styles.spec}
                icon={require('@/assets/icons/turbo.svg')}
                label="Power"
                value={car.power}
              />
              <Spec
                style={styles.spec}
                icon={require('@/assets/icons/engine.svg')}
                label="Engine"
                value={optionLabel(engineTypeOptions, car.engineType)}
              />
              <Spec
                style={styles.spec}
                icon={require('@/assets/icons/gear.svg')}
                label="Transmission"
                value={optionLabel(transmissionOptions, car.transmission)}
              />
              <Spec
                style={styles.spec}
                icon={require('@/assets/icons/transmission.svg')}
                label="Drive"
                value={optionLabel(driveOptions, car.drive)}
              />
            </View>
            <View style={styles.identity}>
              <Pressable
                onPress={() => actions.current.openEdit()}
                disabled={saveCar.isPending}
                style={styles.editable}>
                <View style={styles.identityLeft}>
                  <Field style={styles.half} label="Make" value={car.make} />
                  <Field style={styles.half} label="Model" value={car.model} />
                </View>
                <View style={styles.identityLeft}>
                  <Field style={styles.half} label="Year" value={car.year} />
                  <Field style={styles.half} label="Engine capacity" value={car.displacement} />
                </View>
                <View style={styles.identityLeft}>
                  <Field style={styles.half} label="Color" value={car.color} />
                  <Field style={styles.half} label="Mileage" value={car.mileage} />
                </View>
              </Pressable>

            </View>

            <Link href={`/(tabs)/main/current-car/${id}/service`} asChild>
              <AppButton variant="primary" style={styles.link}>
                Service
              </AppButton>
            </Link>
            <Link href={`/(tabs)/main/current-car/${id}/ideas`} asChild>
              <AppButton variant="primary" style={styles.link}>
                Ideas
              </AppButton>
            </Link>
          </>
        ) : null}
      </ScrollView>
      <CarDetailsModal
        key={editor == null ? 'closed' : 'edit'}
        draft={editor}
        minMileage={car?.mileage ?? null}
        pending={saveCar.isPending}
        errorMessage={saveCar.error?.message ?? null}
        onCancel={() => setEditor(null)}
        onConfirm={(draft) => saveCar.mutate(draft)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    display: 'flex',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    padding: 24,
    gap: 12,
  },
  identity: {
    display: 'flex',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.cardBackground,
    experimental_backgroundImage: colors.cardGradient,
    borderRadius: colors.radius,
    padding: 20,
  },
  identityLeft: {
    width: '100%',
    flexDirection: 'row',
    marginHorizontal: -10,
  },
  half: {
    width: '50%',
    paddingHorizontal: 10,
  },
  specs: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  spec: {
    flexGrow: 1,
    flexBasis: '21%',
  },
  editable: {
    width: '100%',
    gap: 12,
  },
  field: {
    gap: 2,
  },
  label: {
    opacity: 0.6,
  },
  photoBlock: {
    width: '100%',
    gap: 8,
  },
  photoButton: {
    top: 20,
    left: -20,
    height: 200,
    overflow: 'hidden',
    borderRadius: 12,
  },
  photoPressed: {
    opacity: 0.88,
  },
  photo: {
    right: 270,
    width: 550,
    height: 200,
    borderRadius: 12,
  },
  photoHint: {
    marginTop: 10,
    opacity: 0.7,
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(127, 127, 127, 0.15)',
  },
  link: {
    width: '100%',
    borderRadius: colors.radius,
  },
  muted: {
    opacity: 0.7,
  },
  errorText: {
    color: '#d32f2f',
  },
  headerButton: {
    marginRight: 16,
  },
});
