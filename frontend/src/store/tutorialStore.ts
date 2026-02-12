import { create } from 'zustand';
import { LayoutRectangle } from 'react-native';

export interface TargetMeasurement extends LayoutRectangle {
  x: number;
  y: number;
}

interface TutorialState {
  isActive: boolean;
  currentStep: number;
  targets: Record<string, TargetMeasurement>;
  hasSeenTutorial: boolean;
  
  startTutorial: () => void;
  stopTutorial: () => void;
  nextStep: () => void;
  registerTarget: (id: string, measurement: TargetMeasurement) => void;
  setHasSeenTutorial: (seen: boolean) => void;
}

export const useTutorialStore = create<TutorialState>((set) => ({
  isActive: false,
  currentStep: 0,
  targets: {},
  hasSeenTutorial: false,

  startTutorial: () => set({ isActive: true, currentStep: 0 }),
  stopTutorial: () => set({ isActive: false }),
  nextStep: () => set((state) => ({ currentStep: state.currentStep + 1 })),
  
  registerTarget: (id, measurement) => 
    set((state) => ({ 
      targets: { ...state.targets, [id]: measurement } 
    })),
    
  setHasSeenTutorial: (seen) => set({ hasSeenTutorial: seen }),
}));
