import { create } from "zustand";

export interface Toast { id: number; tone: "success" | "error"; message: string; action?: { label: string; run: () => void } }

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
  setTimeout(() => useToastStore.getState().dismiss(id), tone === "error" || action ? 8000 : 4000);
}

export const toast = {
  success: (message: string, action?: Toast["action"]) => show("success", message, action),
  error: (message: string) => show("error", message)
};
