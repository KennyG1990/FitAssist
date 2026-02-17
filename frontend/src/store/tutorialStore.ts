import { create } from 'zustand';
import { LayoutRectangle, ScrollView } from 'react-native';
import React from 'react';

export interface TargetMeasurement extends LayoutRectangle {
  x: number;
  y: number;
}

interface TutorialState {
  isActive: boolean;
  currentStep: number;
  targets: Record<string, TargetMeasurement>;
  hasSeenTutorial: boolean;
  scrollRef: React.RefObject<ScrollView> | null;
  
  startTutorial: () => void;
  stopTutorial: () => void;
  nextStep: () => void;
  registerTarget: (id: string, measurement: TargetMeasurement) => void;
  setHasSeenTutorial: (seen: boolean) => void;
  setScrollRef: (ref: React.RefObject<ScrollView>) => void;
  scrollToTarget: (targetId: string) => void;
}

export const useTutorialStore = create<TutorialState>((set, get) => ({
  isActive: false,
  currentStep: 0,
  targets: {},
  hasSeenTutorial: false,
  scrollRef: null,

  startTutorial: () => set({ isActive: true, currentStep: 0 }),
  stopTutorial: () => set({ isActive: false }),
  
  nextStep: () => {
    const state = get();
    const newStep = state.currentStep + 1;
    set({ currentStep: newStep });
  },
  
  registerTarget: (id, measurement) => 
    set((state) => ({ 
      targets: { ...state.targets, [id]: measurement } 
    })),
    
  setHasSeenTutorial: (seen) => set({ hasSeenTutorial: seen }),
  
  setScrollRef: (ref) => set({ scrollRef: ref }),
  
  scrollToTarget: (targetId: string) => {
    const state = get();
    const target = state.targets[targetId];
    const scrollView = state.scrollRef?.current;
    
    if (target && scrollView) {
      // Scroll so the target is roughly centered on screen, with some padding
      const scrollY = Math.max(0, target.y - 150);
      scrollView.scrollTo({ y: scrollY, animated: true });
    }
  },
}));
