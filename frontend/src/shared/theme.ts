import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "journi-theme";

function prefersDark() {
    return (
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
    );
}

function readTheme(): Theme {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === "light" || stored === "dark") {
            return stored;
        }
    } catch {
        // localStorage can be blocked; fall back to the system preference
    }
    return prefersDark() ? "dark" : "light";
}

let theme: Theme = readTheme();
const listeners = new Set<() => void>();

function applyTheme() {
    document.documentElement.classList.toggle("dark", theme === "dark");
}

function emit() {
    applyTheme();
    for (const listener of listeners) {
        listener();
    }
}

export function toggleTheme() {
    theme = theme === "dark" ? "light" : "dark";
    try {
        localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // ignore storage errors, the class is still applied
    }
    emit();
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

function getSnapshot() {
    return theme;
}

export function useTheme() {
    return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

applyTheme();
