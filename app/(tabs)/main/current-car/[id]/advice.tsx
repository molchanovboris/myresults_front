import { useHeaderHeight } from '@react-navigation/elements';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AdviceComposer } from '@/components/advice-composer';
import { AdviceProposal } from '@/components/advice-proposal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { colors } from '@/constants/colors';
import { useCurrentMileage, useServices } from '@/lib/hooks/use-services';
import { formatMileage, planKey, plannedServices } from '@/lib/service-plan';
import { EMPTY_ADVICE_CHAT, useAdviceChatStore, type AdviceMessage } from '@/lib/stores/use-advice-chat-store';

const QUICK_PROMPTS = [
  'Что стоит сделать в ближайшее время?',
  'Составь план обслуживания на следующие 30 000 км',
  'Составь план обслуживания на следующие 60 000 км',
  'Составь план обслуживания на 3 года, я проезжаю 15 000 км в год',
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  intro: {
    gap: 12,
    paddingTop: 8,
  },
  muted: {
    opacity: 0.7,
  },
  prompt: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.buttonSecondaryBorder,
    backgroundColor: colors.buttonSecondaryBackground,
  },
  bubbleText: {
    color: colors.buttonText,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.cardBackground,
  },
  reply: {
    gap: 12,
  },
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  error: {
    gap: 8,
  },
  errorText: {
    color: '#d32f2f',
  },
});

function lastProposalId(messages: AdviceMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role === 'assistant' && message.items.length > 0) return message.id;
  }
  return null;
}

export default function CurrentCarAdviceScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const carId = (Array.isArray(params.id) ? params.id[0] : params.id) ?? '';
  const headerHeight = useHeaderHeight();
  const scroll = useRef<ScrollView>(null);
  const positions = useRef<Record<string, number>>({});
  const scrolledTo = useRef<string | null>(null);

  const chat = useAdviceChatStore((state) => state.chats[carId]) ?? EMPTY_ADVICE_CHAT;
  const send = useAdviceChatStore((state) => state.send);
  const retry = useAdviceChatStore((state) => state.retry);
  const clear = useAdviceChatStore((state) => state.clear);
  const { data: servicesData } = useServices(carId);
  const { mileage } = useCurrentMileage(carId);

  const plannedKeys = new Set(
    plannedServices(servicesData?.services ?? []).map((plan) => planKey(plan.title, plan.recommendedMileage)),
  );
  const latestProposal = lastProposalId(chat.messages);
  const last = chat.messages[chat.messages.length - 1];

  const ask = (question: string) => {
    if (!carId) return;
    Keyboard.dismiss();
    send(carId, question);
  };

  // A long proposal is shown from its beginning; everything else scrolls to the end.
  const followLatest = () => {
    if (!last) return;
    const target = `${last.id}:${chat.pending}:${chat.error ?? ''}`;
    if (scrolledTo.current === target) return;
    if (last.role === 'assistant' && last.items.length > 0) {
      const y = positions.current[last.id];
      if (y == null) return;
      scroll.current?.scrollTo({ y: Math.max(y - 16, 0), animated: true });
    } else {
      scroll.current?.scrollToEnd({ animated: true });
    }
    scrolledTo.current = target;
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () =>
            chat.messages.length > 0 ? (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => clear(carId)}>
                <ThemedText>Clear</ThemedText>
              </Pressable>
            ) : null,
        }}
      />
      <KeyboardAvoidingView style={styles.container} behavior="padding" keyboardVerticalOffset={headerHeight}>
        <ScrollView
          ref={scroll}
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onContentSizeChange={followLatest}>
          {chat.messages.length === 0 ? (
            <View style={styles.intro}>
              <ThemedText type="subtitle">Plan your maintenance</ThemedText>
              <ThemedText style={styles.muted}>
                {mileage != null ? `Current mileage: ${formatMileage(mileage)}. ` : ''}
                Ask a question or describe how far ahead you want to plan. You can refine the answer in the next
                message.
              </ThemedText>
              {QUICK_PROMPTS.map((prompt) => (
                <Pressable key={prompt} style={styles.prompt} accessibilityRole="button" onPress={() => ask(prompt)}>
                  <ThemedText style={styles.bubbleText}>{prompt}</ThemedText>
                </Pressable>
              ))}
            </View>
          ) : null}

          {chat.messages.map((message) =>
            message.role === 'user' ? (
              <View key={message.id} style={styles.userBubble}>
                <ThemedText style={styles.bubbleText}>{message.content}</ThemedText>
              </View>
            ) : (
              <View
                key={message.id}
                style={styles.reply}
                onLayout={(event) => {
                  positions.current[message.id] = event.nativeEvent.layout.y;
                  if (message.id === last?.id) followLatest();
                }}>
                {message.content ? <ThemedText selectable>{message.content}</ThemedText> : null}
                {message.items.length > 0 ? (
                  <AdviceProposal
                    carId={carId}
                    messageId={message.id}
                    items={message.items}
                    plannedKeys={plannedKeys}
                    currentMileage={mileage}
                    initiallyOpen={message.id === latestProposal}
                  />
                ) : null}
              </View>
            ),
          )}

          {chat.pending ? (
            <View style={styles.pending}>
              <ActivityIndicator />
              <ThemedText style={styles.muted}>Thinking…</ThemedText>
            </View>
          ) : null}
          {chat.error ? (
            <View style={styles.error}>
              <ThemedText style={styles.errorText}>{chat.error}</ThemedText>
              <AppButton variant="secondary" onPress={() => retry(carId)}>
                Try again
              </AppButton>
            </View>
          ) : null}
        </ScrollView>
        <AdviceComposer disabled={chat.pending || !carId} onSend={ask} />
      </KeyboardAvoidingView>
    </ThemedView>
  );
}
