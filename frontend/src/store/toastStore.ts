import { create } from "zustand";

export interface Toast { id: number; tone: "success" | "error" | "warning"; message: string; action?: { label: string; run: () => void } }

interface ToastState { toasts: Toast[]; dismiss: (id: number) => void }

export const useToastStore = create<ToastState>(set => ({
  toasts: [],
  dismiss: id => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
}));

let nextId = 1;

function show(tone: Toast["tone"], message: string, action?: Toast["action"]) {
  const id = nextId++;
  // Repeating a message replaces it rather than piling up copies.
  useToastStore.setState(s => ({ toasts: [...s.toasts.filter(t => t.message !== message), { id, tone, message, action }].slice(-3) }));
  setTimeout(() => useToastStore.getState().dismiss(id), tone !== "success" || action ? 8000 : 4000);
}

// Stock warnings stay on the bell, so they can make way for the cart.
export function dismissWarnings() {
  useToastStore.setState(s => ({ toasts: s.toasts.filter(t => t.tone !== "warning") }));
}

export const toast = {
  success: (message: string, action?: Toast["action"]) => show("success", message, action),
  warning: (message: string, action?: Toast["action"]) => show("warning", message, action),
  error: (message: string) => show("error", message)
};
