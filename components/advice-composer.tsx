import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors } from '@/constants/colors';
import { fontFamily } from '@/lib/fonts';
import { MAX_ADVICE_MESSAGE_LENGTH } from '@/lib/stores/use-advice-chat-store';

type AdviceComposerProps = {
  disabled?: boolean;
  onSend: (message: string) => void;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 128,
    paddingHorizontal: 18,
    paddingTop: 13,
    paddingBottom: 13,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.buttonSecondaryBorder,
    backgroundColor: colors.inputBackground,
    color: colors.inputText,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 20,
  },
  send: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.buttonPrimaryBackground,
    borderWidth: 1,
    borderColor: colors.buttonSecondaryBorder,
  },
  sendDisabled: {
    opacity: 0.4,
  },
});

export function AdviceComposer({ disabled = false, onSend }: AdviceComposerProps) {
  const [text, setText] = useState('');
  const canSend = !disabled && text.trim().length > 0;

  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="Ask about maintenance…"
        placeholderTextColor="#8E8E93"
        multiline
        maxLength={MAX_ADVICE_MESSAGE_LENGTH}
        accessibilityLabel="Message"
      />
      <Pressable
        style={[styles.send, !canSend && styles.sendDisabled]}
        onPress={send}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Send">
        <Ionicons name="arrow-up" size={22} color={colors.buttonPrimaryText} />
      </Pressable>
    </View>
  );
}
