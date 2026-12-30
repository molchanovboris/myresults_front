import { create } from 'zustand';

import { fetchCarAdvice } from '@/features/service-records';
import { planKey } from '@/lib/service-plan';
import { useAppStore } from '@/lib/stores/use-app-store';
import type { AdviceHistoryItem, AdviceRecommendation } from '@/lib/types';

const MAX_HISTORY = 10;

export const MAX_ADVICE_MESSAGE_LENGTH = 1000;

export type AdviceItem = AdviceRecommendation & {
  id: string;
  selected: boolean;
  added: boolean;
};

export type AdviceMessage =
  | { id: string; role: 'user'; content: string }
  | { id: string; role: 'assistant'; content: string; items: AdviceItem[] };

export type AdviceChat = {
  messages: AdviceMessage[];
  pending: boolean;
  error: string | null;
};

type AdviceChatState = {
  chats: Record<string, AdviceChat>;
  send: (carId: string, question: string) => Promise<void>;
  retry: (carId: string) => Promise<void>;
  setSelected: (carId: string, messageId: string, itemIds: string[], selected: boolean) => void;
  markAdded: (carId: string, messageId: string, itemIds: string[]) => void;
  clear: (carId: string) => void;
};

export const EMPTY_ADVICE_CHAT: AdviceChat = { messages: [], pending: false, error: null };

let nextId = 0;

function createId() {
  nextId += 1;
  return String(nextId);
}

function toHistory(messages: AdviceMessage[]): AdviceHistoryItem[] {
  return messages.slice(-MAX_HISTORY).map((message) =>
    message.role === 'user'
      ? { role: 'user', content: message.content }
      : {
          role: 'assistant',
          content: message.content,
          recommendations: message.items.map(({ title, recommendedMileage }) => ({ title, recommendedMileage })),
        },
  );
}

function updateItems(chat: AdviceChat, messageId: string, itemIds: string[], patch: Partial<AdviceItem>) {
  const ids = new Set(itemIds);
  return {
    ...chat,
    messages: chat.messages.map((message) =>
      message.id === messageId && message.role === 'assistant'
        ? { ...message, items: message.items.map((item) => (ids.has(item.id) ? { ...item, ...patch } : item)) }
        : message,
    ),
  };
}

/** Conversations live in memory only and survive leaving the advice screen. */
export const useAdviceChatStore = create<AdviceChatState>((set, get) => {
  const chatOf = (carId: string) => get().chats[carId] ?? EMPTY_ADVICE_CHAT;
  const put = (carId: string, chat: AdviceChat) => set((state) => ({ chats: { ...state.chats, [carId]: chat } }));

  const request = async (carId: string, messages: AdviceMessage[], question: AdviceMessage) => {
    put(carId, { messages: [...messages, question], pending: true, error: null });

    // The chat may be cleared or the user signed out while the request is in flight.
    const isStale = () => !chatOf(carId).messages.some((message) => message.id === question.id);

    try {
      const answer = await fetchCarAdvice(carId, { question: question.content, history: toHistory(messages) });
      if (isStale()) return;
      const reply: AdviceMessage = {
        id: createId(),
        role: 'assistant',
        content: answer.summary,
        items: answer.recommendations.map((item) => ({
          ...item,
          id: planKey(item.title, item.recommendedMileage),
          selected: true,
          added: false,
        })),
      };
      put(carId, { messages: [...chatOf(carId).messages, reply], pending: false, error: null });
    } catch (error) {
      if (isStale()) return;
      put(carId, {
        ...chatOf(carId),
        pending: false,
        error: error instanceof Error ? error.message : 'Could not get advice',
      });
    }
  };

  return {
    chats: {},
    send: async (carId, question) => {
      const chat = chatOf(carId);
      const content = question.trim().slice(0, MAX_ADVICE_MESSAGE_LENGTH);
      if (chat.pending || !content) return;
      // A failed question is replaced by the new one.
      const messages = chat.error ? chat.messages.slice(0, -1) : chat.messages;
      await request(carId, messages, { id: createId(), role: 'user', content });
    },
    retry: async (carId) => {
      const chat = chatOf(carId);
      const failed = chat.messages[chat.messages.length - 1];
      if (chat.pending || !chat.error || failed?.role !== 'user') return;
      await request(carId, chat.messages.slice(0, -1), failed);
    },
    setSelected: (carId, messageId, itemIds, selected) =>
      put(carId, updateItems(chatOf(carId), messageId, itemIds, { selected })),
    markAdded: (carId, messageId, itemIds) =>
      put(carId, updateItems(chatOf(carId), messageId, itemIds, { added: true })),
    clear: (carId) => put(carId, EMPTY_ADVICE_CHAT),
  };
});

useAppStore.subscribe((state, previous) => {
  if (state.token !== previous.token) useAdviceChatStore.setState({ chats: {} });
});
