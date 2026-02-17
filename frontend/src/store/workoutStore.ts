import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Exercise,
  MuscleGroup,
  WorkoutType,
  Intensity,
  EXERCISES,
  TIMING_BY_WORKOUT_TYPE,
  TimingConfig,
  getExercisesByMuscleGroup,
  getExercisesByCategory,
} from '../data/exerciseDatabase';

export interface CompletedWorkout {
  id: string;
  date: string;
  muscleGroups: MuscleGroup[];
  exercises: Exercise[];
  workoutType: WorkoutType;
  duration: number;
}

export interface GeneratedWorkout {
  warmup: Exercise[];
  main: Exercise[];
  cooldown: Exercise[];
  timing: TimingConfig;
  totalDuration: number;
}

// Check if an exercise matches the user's equipment profile
function exerciseMatchesEquipment(exercise: Exercise, userEquipment: string[]): boolean {
  // No equipment filter set → include everything
  if (userEquipment.length === 0) return true;
  // No requiredEquipment or bodyweight → always included
  const req = exercise.requiredEquipment;
  if (!req || req === 'bodyweight' || req === 'none') return true;
  // Check if user has the required equipment
  return userEquipment.includes(req);
}

interface WorkoutState {
  // Selection state
  selectedMuscleGroups: MuscleGroup[];
  selectedWorkoutType: WorkoutType;
  selectedIntensity: Intensity;
  selectedDuration: number; // in minutes

  // Equipment
  userEquipment: string[];
  setUserEquipment: (equipment: string[]) => void;

  // Generated workout
  currentWorkout: GeneratedWorkout | null;

  // History
  workoutHistory: CompletedWorkout[];

  // Active workout state
  isWorkoutActive: boolean;
  currentExerciseIndex: number;
  currentPhase: 'warmup' | 'main' | 'cooldown';
  timeRemaining: number;
  isResting: boolean;

  // Weight volume tracking for calorie adjustment
  totalWeightVolume: number; // sum of (weight_kg * reps) across all logged sets
  addWeightVolume: (weightKg: number, reps: number) => void;

  // Per-exercise overrides set on the preview screen
  exerciseOverrides: Record<string, { reps: string; weight: string; duration?: number }>;
  setExerciseOverride: (exerciseId: string, reps: string, weight: string, duration?: number) => void;

  // Actions
  setSelectedMuscleGroups: (groups: MuscleGroup[]) => void;
  toggleMuscleGroup: (group: MuscleGroup) => void;
  setWorkoutType: (type: WorkoutType) => void;
  setIntensity: (intensity: Intensity) => void;
  setDuration: (duration: number) => void;
  generateWorkout: () => void;
  setGeneratedWorkout: (workout: GeneratedWorkout) => void;
  updateWorkoutTiming: (timing: Partial<{ workDuration: number; restDuration: number; setRest: number }>) => void;
  generateBlindWorkout: () => void;
  startWorkout: () => void;
  nextExercise: () => void;
  completeWorkout: () => void;
  resetWorkout: () => void;
  setTimeRemaining: (time: number) => void;
  setIsResting: (resting: boolean) => void;
  loadHistory: () => Promise<void>;
  getRecentMuscleGroups: () => MuscleGroup[];
  clearHistory: () => Promise<void>;
}

const HISTORY_KEY = 'workout_history';

// Helper to get random items from array
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  // Initial state
  selectedMuscleGroups: [],
  selectedWorkoutType: 'strength',
  selectedIntensity: 'intermediate',
  selectedDuration: 30,
  userEquipment: [],
  currentWorkout: null,
  workoutHistory: [],
  isWorkoutActive: false,
  currentExerciseIndex: 0,
  currentPhase: 'warmup',
  timeRemaining: 0,
  isResting: false,
  totalWeightVolume: 0,
  exerciseOverrides: {},

  addWeightVolume: (weightKg, reps) =>
    set((state) => ({ totalWeightVolume: state.totalWeightVolume + weightKg * reps })),

  setExerciseOverride: (exerciseId, reps, weight, duration) =>
    set((state) => ({
      exerciseOverrides: {
        ...state.exerciseOverrides,
        [exerciseId]: { reps, weight, ...(duration !== undefined ? { duration } : {}) },
      },
    })),

  setSelectedMuscleGroups: (groups) => set({ selectedMuscleGroups: groups }),
  setUserEquipment: (equipment) => set({ userEquipment: equipment }),

  toggleMuscleGroup: (group) => {
    const current = get().selectedMuscleGroups;
    if (current.includes(group)) {
      set({ selectedMuscleGroups: current.filter((g) => g !== group) });
    } else {
      set({ selectedMuscleGroups: [...current, group] });
    }
  },

  setWorkoutType: (type) => set({ selectedWorkoutType: type }),
  setIntensity: (intensity) => set({ selectedIntensity: intensity }),
  setDuration: (duration) => set({ selectedDuration: duration }),

  generateWorkout: () => {
    const {
      selectedMuscleGroups,
      selectedWorkoutType,
      selectedIntensity,
      selectedDuration,
      userEquipment,
      getRecentMuscleGroups,
    } = get();

    if (selectedMuscleGroups.length === 0) return;

    const recentMuscles = getRecentMuscleGroups();
    const timing = TIMING_BY_WORKOUT_TYPE[selectedWorkoutType];

    // Filter exercises by workout type and intensity
    // Compatibility map for workout types
    const compatibleTypes: Record<WorkoutType, WorkoutType[]> = {
      hiit: ['hiit', 'interval', 'power', 'cardio'],
      cardio: ['cardio', 'hiit', 'interval'],
      power: ['power', 'strength', 'hiit', 'interval'],
      strength: ['strength', 'power', 'interval'],
      interval: ['interval', 'hiit', 'cardio', 'power', 'strength'],
      mobility: ['mobility']
    };

    // Filter exercises by workout type and intensity
    const allowedTypes = compatibleTypes[selectedWorkoutType] || [selectedWorkoutType];
    
    const allMainExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'main' &&
        ex.workoutTypes.some(t => allowedTypes.includes(t)) &&
        ex.intensity.includes(selectedIntensity) &&
        exerciseMatchesEquipment(ex, userEquipment)
    );

    // Get exercises for selected muscle groups
    let eligibleExercises = allMainExercises.filter((ex) =>
      ex.muscleGroups.some((mg) => selectedMuscleGroups.includes(mg))
    );

    // Deprioritize exercises for recently worked muscles
    const prioritizedExercises = eligibleExercises.sort((a, b) => {
      const aRecentCount = a.muscleGroups.filter((mg) => recentMuscles.includes(mg)).length;
      const bRecentCount = b.muscleGroups.filter((mg) => recentMuscles.includes(mg)).length;
      return aRecentCount - bRecentCount;
    });

    // Calculate how many exercises we need based on duration
    const exerciseTime = timing.workDuration + timing.restDuration;
    const warmupTime = 3 * 30; // 3 warmup exercises, ~30s each
    const cooldownTime = 3 * 30; // 3 cooldown exercises, ~30s each
    const mainWorkoutTime = Math.max(0, (selectedDuration * 60) - warmupTime - cooldownTime);
    const numExercises = mainWorkoutTime > 0 
      ? Math.max(3, Math.min(8, Math.floor(mainWorkoutTime / exerciseTime)))
      : 3; // Fallback to minimum exercises if time is too short

    // Select main exercises ensuring variety
    const selectedMain: Exercise[] = [];
    const usedMuscleGroups = new Set<MuscleGroup>();

    // First pass: get at least one exercise per selected muscle group
    for (const muscleGroup of selectedMuscleGroups) {
      const muscleExercises = prioritizedExercises.filter(
        (ex) =>
          ex.muscleGroups.includes(muscleGroup) &&
          !selectedMain.some((s) => s.id === ex.id)
      );
      if (muscleExercises.length > 0 && selectedMain.length < numExercises) {
        const exercise = shuffleArray(muscleExercises)[0];
        selectedMain.push(exercise);
        exercise.muscleGroups.forEach((mg) => usedMuscleGroups.add(mg));
      }
    }

    // Fill remaining slots with variety
    const remaining = prioritizedExercises.filter(
      (ex) => !selectedMain.some((s) => s.id === ex.id)
    );
    const shuffledRemaining = shuffleArray(remaining);
    for (const exercise of shuffledRemaining) {
      if (selectedMain.length >= numExercises) break;
      selectedMain.push(exercise);
    }

    // Get warmup exercises for targeted muscles
    const warmupExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'warmup' &&
        ex.muscleGroups.some((mg) => selectedMuscleGroups.includes(mg))
    );
    const selectedWarmup = shuffleArray(warmupExercises).slice(0, 3);

    // Get cooldown exercises for targeted muscles
    const cooldownExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'cooldown' &&
        ex.muscleGroups.some((mg) => selectedMuscleGroups.includes(mg))
    );
    const selectedCooldown = shuffleArray(cooldownExercises).slice(0, 3);

    // Calculate total duration
    const warmupDuration = selectedWarmup.reduce((sum, ex) => sum + (ex.duration || 30), 0);
    const mainDuration = selectedMain.length * (timing.workDuration + timing.restDuration);
    const cooldownDuration = selectedCooldown.reduce((sum, ex) => sum + (ex.duration || 30), 0);
    const totalDuration = warmupDuration + mainDuration + cooldownDuration;

    set({
      currentWorkout: {
        warmup: selectedWarmup,
        main: shuffleArray(selectedMain),
        cooldown: selectedCooldown,
        timing,
        totalDuration,
      },
    });
  },

  setGeneratedWorkout: (workout: GeneratedWorkout) => set({ currentWorkout: workout }),

  updateWorkoutTiming: (timing: Partial<{ workDuration: number; restDuration: number; setRest: number }>) =>
    set((state) => {
      if (!state.currentWorkout) return state;
      return {
        currentWorkout: {
          ...state.currentWorkout,
          timing: { ...state.currentWorkout.timing, ...timing },
        },
      };
    }),

  generateBlindWorkout: () => {
    const { getRecentMuscleGroups, userEquipment } = get();
    const recentMuscles = getRecentMuscleGroups();

    // All available muscle groups
    const allMuscleGroups: MuscleGroup[] = [
      'chest', 'upper_back', 'lats', 'front_delts', 'side_delts', 'rear_delts',
      'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'lower_back',
      'transverse_abdominis', 'quads', 'hamstrings', 'glutes', 'calves',
      'hip_flexors', 'adductors', 'abductors'
    ];

    // Filter out recently worked muscles and pick 3-5 random ones
    const availableMuscles = allMuscleGroups.filter(mg => !recentMuscles.includes(mg));
    const musclesToUse = availableMuscles.length >= 3 
      ? availableMuscles 
      : allMuscleGroups; // Fall back to all if too many were recently worked

    const shuffledMuscles = shuffleArray(musclesToUse);
    const numMuscles = 3 + Math.floor(Math.random() * 3); // 3-5 muscles
    const selectedMuscles = shuffledMuscles.slice(0, numMuscles);

    // Random workout type
    const workoutTypes: WorkoutType[] = ['hiit', 'cardio', 'power', 'strength', 'mobility'];
    const randomWorkoutType = workoutTypes[Math.floor(Math.random() * workoutTypes.length)];

    // Random intensity (weighted toward intermediate)
    const intensities: Intensity[] = ['beginner', 'intermediate', 'intermediate', 'advanced'];
    const randomIntensity = intensities[Math.floor(Math.random() * intensities.length)];

    // Random duration (weighted toward 20-30 min)
    const durations = [15, 20, 20, 30, 30, 45];
    const randomDuration = durations[Math.floor(Math.random() * durations.length)];

    // Update state with random selections
    set({
      selectedMuscleGroups: selectedMuscles,
      selectedWorkoutType: randomWorkoutType,
      selectedIntensity: randomIntensity,
      selectedDuration: randomDuration,
    });

    // Now generate the workout with these settings
    const timing = TIMING_BY_WORKOUT_TYPE[randomWorkoutType];

    // Filter exercises by workout type and intensity
    // Compatibility map for workout types
    const compatibleTypes: Record<WorkoutType, WorkoutType[]> = {
      hiit: ['hiit', 'interval', 'power', 'cardio'],
      cardio: ['cardio', 'hiit', 'interval'],
      power: ['power', 'strength', 'hiit', 'interval'],
      strength: ['strength', 'power', 'interval'],
      interval: ['interval', 'hiit', 'cardio', 'power', 'strength'],
      mobility: ['mobility']
    };

    // Filter exercises by workout type and intensity
    const allowedTypes = compatibleTypes[randomWorkoutType] || [randomWorkoutType];

    const allMainExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'main' &&
        ex.workoutTypes.some(t => allowedTypes.includes(t)) &&
        ex.intensity.includes(randomIntensity) &&
        exerciseMatchesEquipment(ex, userEquipment)
    );

    // Get exercises for selected muscle groups
    let eligibleExercises = allMainExercises.filter((ex) =>
      ex.muscleGroups.some((mg) => selectedMuscles.includes(mg))
    );

    // Deprioritize exercises for recently worked muscles
    const prioritizedExercises = eligibleExercises.sort((a, b) => {
      const aRecentCount = a.muscleGroups.filter((mg) => recentMuscles.includes(mg)).length;
      const bRecentCount = b.muscleGroups.filter((mg) => recentMuscles.includes(mg)).length;
      return aRecentCount - bRecentCount;
    });

    // Calculate number of exercises
    const exerciseTime = timing.workDuration + timing.restDuration;
    const warmupTime = 3 * 30;
    const cooldownTime = 3 * 30;
    const mainWorkoutTime = Math.max(0, (randomDuration * 60) - warmupTime - cooldownTime);
    const numExercises = mainWorkoutTime > 0 
      ? Math.max(3, Math.min(8, Math.floor(mainWorkoutTime / exerciseTime)))
      : 3;

    // Select main exercises
    const selectedMain: Exercise[] = [];
    
    for (const muscleGroup of selectedMuscles) {
      const muscleExercises = prioritizedExercises.filter(
        (ex) =>
          ex.muscleGroups.includes(muscleGroup) &&
          !selectedMain.some((s) => s.id === ex.id)
      );
      if (muscleExercises.length > 0 && selectedMain.length < numExercises) {
        const exercise = shuffleArray(muscleExercises)[0];
        selectedMain.push(exercise);
      }
    }

    const remaining = prioritizedExercises.filter(
      (ex) => !selectedMain.some((s) => s.id === ex.id)
    );
    const shuffledRemaining = shuffleArray(remaining);
    for (const exercise of shuffledRemaining) {
      if (selectedMain.length >= numExercises) break;
      selectedMain.push(exercise);
    }

    // Get warmup and cooldown
    const warmupExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'warmup' &&
        ex.muscleGroups.some((mg) => selectedMuscles.includes(mg))
    );
    const selectedWarmup = shuffleArray(warmupExercises).slice(0, 3);

    const cooldownExercises = EXERCISES.filter(
      (ex) =>
        ex.category === 'cooldown' &&
        ex.muscleGroups.some((mg) => selectedMuscles.includes(mg))
    );
    const selectedCooldown = shuffleArray(cooldownExercises).slice(0, 3);

    // Calculate total duration
    const warmupDuration = selectedWarmup.reduce((sum, ex) => sum + (ex.duration || 30), 0);
    const mainDuration = selectedMain.length * (timing.workDuration + timing.restDuration);
    const cooldownDuration = selectedCooldown.reduce((sum, ex) => sum + (ex.duration || 30), 0);
    const totalDuration = warmupDuration + mainDuration + cooldownDuration;

    set({
      currentWorkout: {
        warmup: selectedWarmup,
        main: shuffleArray(selectedMain),
        cooldown: selectedCooldown,
        timing,
        totalDuration,
      },
    });
  },

  startWorkout: () => {
    const { currentWorkout } = get();
    if (!currentWorkout || currentWorkout.warmup.length === 0) return;

    const firstExercise = currentWorkout.warmup[0];
    set({
      isWorkoutActive: true,
      currentExerciseIndex: 0,
      currentPhase: 'warmup',
      timeRemaining: firstExercise.duration || 30,
      isResting: false,
    });
  },

  nextExercise: () => {
    const { currentWorkout, currentExerciseIndex, currentPhase, isResting } = get();
    if (!currentWorkout) return;

    // If we're not resting and it's a main exercise, go to rest first
    if (!isResting && currentPhase === 'main') {
      set({
        isResting: true,
        timeRemaining: currentWorkout.timing.restDuration,
      });
      return;
    }

    const phases: ('warmup' | 'main' | 'cooldown')[] = ['warmup', 'main', 'cooldown'];
    const currentExercises = currentWorkout[currentPhase];

    if (currentExerciseIndex < currentExercises.length - 1) {
      // Move to next exercise in current phase
      const nextExercise = currentExercises[currentExerciseIndex + 1];
      set({
        currentExerciseIndex: currentExerciseIndex + 1,
        timeRemaining:
          currentPhase === 'main'
            ? currentWorkout.timing.workDuration
            : nextExercise.duration || 30,
        isResting: false,
      });
    } else {
      // Move to next phase
      const currentPhaseIndex = phases.indexOf(currentPhase);
      if (currentPhaseIndex < phases.length - 1) {
        const nextPhase = phases[currentPhaseIndex + 1];
        const nextExercise = currentWorkout[nextPhase][0];
        set({
          currentPhase: nextPhase,
          currentExerciseIndex: 0,
          timeRemaining:
            nextPhase === 'main'
              ? currentWorkout.timing.workDuration
              : nextExercise.duration || 30,
          isResting: false,
        });
      } else {
        // Workout complete
        get().completeWorkout();
      }
    }
  },

  completeWorkout: async () => {
    const { currentWorkout, selectedMuscleGroups, selectedWorkoutType, selectedDuration, workoutHistory } = get();
    if (!currentWorkout) return;

    const completedWorkout: CompletedWorkout = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      muscleGroups: selectedMuscleGroups,
      exercises: [...currentWorkout.warmup, ...currentWorkout.main, ...currentWorkout.cooldown],
      workoutType: selectedWorkoutType,
      duration: selectedDuration,
    };

    const newHistory = [completedWorkout, ...workoutHistory].slice(0, 30); // Keep last 30

    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
    } catch (error) {
      console.error('Failed to save workout history:', error);
    }

    set({
      workoutHistory: newHistory,
      isWorkoutActive: false,
      currentExerciseIndex: 0,
      currentPhase: 'warmup',
      timeRemaining: 0,
      isResting: false,
      totalWeightVolume: 0,
      exerciseOverrides: {},
    });
  },

  resetWorkout: () => {
    set({
      currentWorkout: null,
      isWorkoutActive: false,
      currentExerciseIndex: 0,
      currentPhase: 'warmup',
      timeRemaining: 0,
      isResting: false,
      totalWeightVolume: 0,
      exerciseOverrides: {},
    });
  },

  setTimeRemaining: (time) => set({ timeRemaining: time }),
  setIsResting: (resting) => set({ isResting: resting }),

  loadHistory: async () => {
    try {
      const stored = await AsyncStorage.getItem(HISTORY_KEY);
      if (stored) {
        set({ workoutHistory: JSON.parse(stored) });
      }
    } catch (error) {
      console.error('Failed to load workout history:', error);
    }
  },

  getRecentMuscleGroups: () => {
    const { workoutHistory } = get();
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 2);

    const recentWorkouts = workoutHistory.filter(
      (w) => new Date(w.date) >= threeDaysAgo
    );

    const recentMuscles = new Set<MuscleGroup>();
    recentWorkouts.forEach((w) => {
      w.muscleGroups.forEach((mg) => recentMuscles.add(mg));
    });

    return Array.from(recentMuscles);
  },

  clearHistory: async () => {
    try {
      await AsyncStorage.removeItem(HISTORY_KEY);
      set({ workoutHistory: [] });
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  },
}));
