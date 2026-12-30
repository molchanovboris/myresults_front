import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { AppSelect } from '@/components/ui/app-select';
import { AppTextField } from '@/components/ui/app-text-field';
import { ScreenTitle } from '@/components/ui/screen-title';
import { driveOptions, engineTypeOptions, transmissionOptions } from '@/lib/car-specs';
import { useCreateCar } from '@/lib/hooks/use-create-car';
import { queryClient } from '@/lib/query-client';
import { useAppStore } from '@/lib/stores/use-app-store';
import type { CreateCarInput, DriveType, EngineType, Transmission } from '@/lib/types';

type CarDetailsFormValues = {
  make: string;
  model: string;
  year: string;
  color: string;
  mileage: string;
  engineType: EngineType | '';
  transmission: Transmission | '';
  drive: DriveType | '';
  displacement: string;
  power: string;
};

function displacementText(value: string) {
  const cleaned = value.replace(/[^\d.]/g, '');
  const [whole, ...fraction] = cleaned.split('.');
  if (fraction.length === 0) return whole;
  return `${whole}.${fraction.join('').slice(0, 2)}`;
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, '').slice(0, 4);
}

function paramValue(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw ?? '';
}

export default function NewCarDetailsScreen() {
  const params = useLocalSearchParams<{
    vin?: string;
    make?: string;
    model?: string;
    year?: string;
  }>();
  const vin = paramValue(params.vin).trim().toUpperCase();
  const createCar = useCreateCar();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CarDetailsFormValues>({
    mode: 'onChange',
    defaultValues: {
      make: paramValue(params.make),
      model: paramValue(params.model),
      year: paramValue(params.year),
      color: '',
      mileage: '',
      engineType: '',
      transmission: '',
      drive: '',
      displacement: '',
      power: '',
    },
  });

  const onCreate = ({
    make,
    model,
    year,
    color,
    mileage,
    engineType,
    transmission,
    drive,
    displacement,
    power,
  }: CarDetailsFormValues) => {
    if (!engineType || !transmission || !drive) return;
    const yearNumber = Number(year);
    const input: CreateCarInput = {
      make: make.trim(),
      model: model.trim(),
      mileage: Number(mileage),
      engineType,
      transmission,
      drive,
      displacement: Number(displacement),
      power: Number(power),
    };

    if (vin) input.vin = vin;
    if (year.trim()) input.year = yearNumber;
    if (color.trim()) input.color = color.trim();

    createCar.mutate(input, {
      onSuccess: (created) => {
        const token = useAppStore.getState().token;
        queryClient.setQueryData(['cars', token, created.car.id], created);
        router.replace(`/(tabs)/main/current-car/${created.car.id}`);
      },
    });
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScreenTitle>Car details</ScreenTitle>
        {vin ? <ThemedText style={styles.subtitle}>VIN {vin}</ThemedText> : null}

        <Controller
          control={control}
          name="make"
          rules={{ required: 'Make is required' }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Make"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="words"
              error={!!errors.make}
            />
          )}
        />
        {errors.make ? <ThemedText style={styles.errorText}>{errors.make.message}</ThemedText> : null}

        <Controller
          control={control}
          name="model"
          rules={{ required: 'Model is required' }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Model"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="words"
              error={!!errors.model}
            />
          )}
        />
        {errors.model ? <ThemedText style={styles.errorText}>{errors.model.message}</ThemedText> : null}

        <Controller
          control={control}
          name="year"
          rules={{
            validate: (value) => {
              if (!value.trim()) return true;
              const yearValue = Number(value);
              if (!Number.isInteger(yearValue) || yearValue < 1900 || yearValue > 2100) {
                return 'Year must be a whole number from 1900 to 2100';
              }
              return true;
            },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Year"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="number-pad"
              error={!!errors.year}
            />
          )}
        />
        {errors.year ? <ThemedText style={styles.errorText}>{errors.year.message}</ThemedText> : null}

        <Controller
          control={control}
          name="mileage"
          rules={{
            required: 'Mileage is required',
            validate: (value) => /^\d+$/.test(value.trim()) || 'Mileage must be a whole number',
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Mileage"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="number-pad"
              error={!!errors.mileage}
            />
          )}
        />
        {errors.mileage ? <ThemedText style={styles.errorText}>{errors.mileage.message}</ThemedText> : null}

        <Controller
          control={control}
          name="color"
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Color"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="words"
            />
          )}
        />

        <Controller
          control={control}
          name="engineType"
          rules={{ required: 'Engine type is required' }}
          render={({ field: { onChange, value } }) => (
            <AppSelect
              label="Engine type"
              value={value}
              options={engineTypeOptions}
              onChange={onChange}
              error={!!errors.engineType}
            />
          )}
        />
        {errors.engineType ? <ThemedText style={styles.errorText}>{errors.engineType.message}</ThemedText> : null}

        <Controller
          control={control}
          name="transmission"
          rules={{ required: 'Transmission is required' }}
          render={({ field: { onChange, value } }) => (
            <AppSelect
              label="Transmission"
              value={value}
              options={transmissionOptions}
              onChange={onChange}
              error={!!errors.transmission}
            />
          )}
        />
        {errors.transmission ? <ThemedText style={styles.errorText}>{errors.transmission.message}</ThemedText> : null}

        <Controller
          control={control}
          name="drive"
          rules={{ required: 'Drive is required' }}
          render={({ field: { onChange, value } }) => (
            <AppSelect
              label="Drive"
              value={value}
              options={driveOptions}
              onChange={onChange}
              error={!!errors.drive}
            />
          )}
        />
        {errors.drive ? <ThemedText style={styles.errorText}>{errors.drive.message}</ThemedText> : null}

        <Controller
          control={control}
          name="displacement"
          rules={{
            required: 'Engine capacity is required',
            validate: (value) => {
              if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return 'Enter an engine capacity';
              const displacementValue = Number(value);
              if (displacementValue < 0.2 || displacementValue > 10) {
                return 'Engine capacity must be from 0.2 to 10';
              }
              return true;
            },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Engine capacity"
              value={value}
              onChangeText={(next) => onChange(displacementText(next))}
              onBlur={onBlur}
              keyboardType="decimal-pad"
              error={!!errors.displacement}
            />
          )}
        />
        {errors.displacement ? <ThemedText style={styles.errorText}>{errors.displacement.message}</ThemedText> : null}

        <Controller
          control={control}
          name="power"
          rules={{
            required: 'Power is required',
            validate: (value) => {
              if (!/^\d+$/.test(value.trim())) return 'Power must be a whole number';
              const powerValue = Number(value);
              if (powerValue < 30 || powerValue > 5000) return 'Power must be from 30 to 5000';
              return true;
            },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Power"
              value={value}
              onChangeText={(next) => onChange(digitsOnly(next))}
              onBlur={onBlur}
              keyboardType="number-pad"
              error={!!errors.power}
            />
          )}
        />
        {errors.power ? <ThemedText style={styles.errorText}>{errors.power.message}</ThemedText> : null}

        {createCar.error ? <ThemedText style={styles.errorText}>{createCar.error.message}</ThemedText> : null}

        <AppButton
          onPress={handleSubmit(onCreate)}
          loading={createCar.isPending}
          disabled={createCar.isPending}>
          Create car
        </AppButton>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 24,
    gap: 12,
  },
  subtitle: {
    opacity: 0.7,
  },
  errorText: {
    color: '#d32f2f',
    marginTop: -6,
  },
});
