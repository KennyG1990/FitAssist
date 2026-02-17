import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LiftEntry {
  id: string;
  date: string;
  weight: number; // in kg, always stored metric
  reps: number;
  estimated1RM: number; // Epley formula
  notes?: string;
}

export interface LiftExercise {
  id: string;
  name: string;
  icon: string; // Ionicons name
  entries: LiftEntry[];
  personalRecord: number; // best estimated 1RM
}

const DEFAULT_LIFTS: LiftExercise[] = [
  { id: 'bench_press', name: 'Bench Press', icon: 'barbell-outline', entries: [], personalRecord: 0 },
  { id: 'squat', name: 'Squat', icon: 'fitness-outline', entries: [], personalRecord: 0 },
  { id: 'deadlift', name: 'Deadlift', icon: 'trending-up-outline', entries: [], personalRecord: 0 },
  { id: 'overhead_press', name: 'Overhead Press', icon: 'arrow-up-outline', entries: [], personalRecord: 0 },
  { id: 'barbell_row', name: 'Barbell Row', icon: 'swap-horizontal-outline', entries: [], personalRecord: 0 },
  { id: 'pull_up', name: 'Pull Up', icon: 'body-outline', entries: [], personalRecord: 0 },
];

interface NotebookState {
  lifts: LiftExercise[];
  addEntry: (liftId: string, weight: number, reps: number, notes?: string) => void;
  removeEntry: (liftId: string, entryId: string) => void;
  addCustomLift: (name: string, icon: string) => void;
  removeLift: (liftId: string) => void;
  loadNotebook: () => Promise<void>;
  clearNotebook: () => Promise<void>;
}

const NOTEBOOK_KEY = 'fitness_notebook';

// Epley formula: 1RM = weight * (1 + reps / 30)
const calculate1RM = (weight: number, reps: number): number => {
  if (reps === 1) return weight;
  if (reps === 0 || weight === 0) return 0;
  return Math.round(weight * (1 + reps / 30));
};

export const useNotebookStore = create<NotebookState>((set, get) => ({
  lifts: DEFAULT_LIFTS,

  addEntry: (liftId: string, weight: number, reps: number, notes?: string) => {
    const estimated1RM = calculate1RM(weight, reps);
    const entry: LiftEntry = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      weight,
      reps,
      estimated1RM,
      notes,
    };

    set((state) => {
      const updatedLifts = state.lifts.map((lift) => {
        if (lift.id !== liftId) return lift;
        const newEntries = [entry, ...lift.entries].slice(0, 100); // Keep last 100
        const newPR = Math.max(lift.personalRecord, estimated1RM);
        return { ...lift, entries: newEntries, personalRecord: newPR };
      });

      // Persist
      AsyncStorage.setItem(NOTEBOOK_KEY, JSON.stringify(updatedLifts)).catch(console.error);
      return { lifts: updatedLifts };
    });
  },

  removeEntry: (liftId: string, entryId: string) => {
    set((state) => {
      const updatedLifts = state.lifts.map((lift) => {
        if (lift.id !== liftId) return lift;
        const newEntries = lift.entries.filter((e) => e.id !== entryId);
        const newPR = newEntries.reduce((max, e) => Math.max(max, e.estimated1RM), 0);
        return { ...lift, entries: newEntries, personalRecord: newPR };
      });
      AsyncStorage.setItem(NOTEBOOK_KEY, JSON.stringify(updatedLifts)).catch(console.error);
      return { lifts: updatedLifts };
    });
  },

  addCustomLift: (name: string, icon: string) => {
    const newLift: LiftExercise = {
      id: `custom_${Date.now()}`,
      name,
      icon,
      entries: [],
      personalRecord: 0,
    };
    set((state) => {
      const updatedLifts = [...state.lifts, newLift];
      AsyncStorage.setItem(NOTEBOOK_KEY, JSON.stringify(updatedLifts)).catch(console.error);
      return { lifts: updatedLifts };
    });
  },

  removeLift: (liftId: string) => {
    set((state) => {
      const updatedLifts = state.lifts.filter((l) => l.id !== liftId);
      AsyncStorage.setItem(NOTEBOOK_KEY, JSON.stringify(updatedLifts)).catch(console.error);
      return { lifts: updatedLifts };
    });
  },

  loadNotebook: async () => {
    try {
      const stored = await AsyncStorage.getItem(NOTEBOOK_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Merge with defaults to pick up any new default lifts
        const storedIds = parsed.map((l: LiftExercise) => l.id);
        const missingDefaults = DEFAULT_LIFTS.filter((d) => !storedIds.includes(d.id));
        set({ lifts: [...parsed, ...missingDefaults] });
      }
    } catch (error) {
      console.error('Failed to load notebook:', error);
    }
  },

  clearNotebook: async () => {
    await AsyncStorage.removeItem(NOTEBOOK_KEY);
    set({ lifts: DEFAULT_LIFTS });
  },
}));
