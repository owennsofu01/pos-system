import { create } from "zustand";
import { AskMessage } from "../services/ai.service";
import { useAuthStore } from "./authStore";

// Kept while moving between screens, dropped on sign-out. Never saved to disk.
export const useAskStore = create<{ messages: AskMessage[] }>(() => ({ messages: [] }));

useAuthStore.subscribe((now, prev) => { if (now.staff?.id !== prev.staff?.id) useAskStore.setState({ messages: [] }); });
