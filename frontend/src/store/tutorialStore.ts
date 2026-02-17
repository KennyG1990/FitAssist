import { create } from 'zustand';

interface TutorialState {
  isActive: boolean;
  currentStep: number;
  startTutorial: () => void;
  stopTutorial: () => void;
  nextStep: () => void;
  prevStep: () => void;
}

export const useTutorialStore = create<TutorialState>((set, get) => ({
  isActive: false,
  currentStep: 0,

  startTutorial: () => set({ isActive: true, currentStep: 0 }),
  stopTutorial: () => set({ isActive: false, currentStep: 0 }),
  nextStep: () => set({ currentStep: get().currentStep + 1 }),
  prevStep: () => set({ currentStep: Math.max(0, get().currentStep - 1) }),
}));
