import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Calendar from 'expo-calendar';
import { Platform } from 'react-native';
import {
  Exercise,
  MuscleGroup,
  WorkoutType,
  Intensity,
  EXERCISES,
  MUSCLE_GROUP_DISPLAY,
  TIMING_BY_WORKOUT_TYPE,
} from '../data/exerciseDatabase';

export interface DayPlan {
  dayIndex: number; // 0 = Sunday, 1 = Monday, etc.
  isRestDay: boolean;
  muscleGroups: MuscleGroup[];
  workoutType: WorkoutType;
  workoutTypes?: WorkoutType[]; // For combo workouts
  intensity: Intensity;
  duration: number; // minutes
  exercises: Exercise[];
  isCompleted: boolean;
}

export interface MacroRecommendation {
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fats: number; // grams
  fiber: number; // grams
  water: number; // liters
}

export interface WeeklyPlan {
  id: string;
  weekStartDate: string; // ISO date of Sunday
  days: DayPlan[];
  createdAt: string;
  name: string;
}

export interface UserMacroProfile {
  dailyCalories: number;
  proteinPerKg: number;
  carbPercentage: number;
  fatPercentage: number;
}

interface WeeklyPlanState {
  currentPlan: WeeklyPlan | null;
  savedPlans: WeeklyPlan[];
  planMode: 'auto' | 'manual';
  
  // Auto-generation settings
  autoSettings: {
    workoutDays: number[]; // Days of week to workout
    focusAreas: MuscleGroup[];
    preferredWorkoutTypes: WorkoutType[];
    intensity: Intensity;
    durationPerDay: number;
    goal: 'lose_weight' | 'build_muscle' | 'maintain' | 'improve_endurance';
  };

  // Actions
  setPlanMode: (mode: 'auto' | 'manual') => void;
  updateAutoSettings: (settings: Partial<WeeklyPlanState['autoSettings']>) => void;
  generateAutoPlan: (userWeight: number) => void;
  createEmptyPlan: () => void;
  updateDayPlan: (dayIndex: number, updates: Partial<DayPlan>) => void;
  setDayExercises: (dayIndex: number, exercises: Exercise[]) => void;
  toggleRestDay: (dayIndex: number) => void;
  savePlan: (name: string) => Promise<void>;
  loadPlans: () => Promise<void>;
  loadPlan: (planId: string) => void;
  loadCurrentPlan: () => Promise<void>;
  deletePlan: (planId: string) => Promise<void>;
  markDayCompleted: (dayIndex: number) => void;
  exportToCalendar: () => Promise<boolean>;
  
  // Macro calculations
  getDayMacros: (dayIndex: number, userWeight: number, userGoal: string) => MacroRecommendation;
  getWeeklyMacros: (userWeight: number, userGoal: string) => MacroRecommendation[];
  
  // Calendar-aware helpers
  getTodayWorkout: () => DayPlan | null;
  isCurrentWeek: () => boolean;
  getTodayDayIndex: () => number;
  getDateForDay: (dayIndex: number) => string; // Returns formatted date like "Feb 10"
}

const PLANS_KEY = 'weekly_plans';
const CURRENT_PLAN_KEY = 'current_plan';

// MET values for calorie calculation
const MET_VALUES: Record<WorkoutType, Record<Intensity, number>> = {
  hiit: { beginner: 8, intermediate: 10, advanced: 12 },
  cardio: { beginner: 5, intermediate: 7, advanced: 9 },
  power: { beginner: 6, intermediate: 8, advanced: 10 },
  strength: { beginner: 4, intermediate: 6, advanced: 8 },
  mobility: { beginner: 2.5, intermediate: 3, advanced: 3.5 },
  interval: { beginner: 6, intermediate: 8, advanced: 10 },
};

// Macro multipliers based on workout type
const MACRO_PROFILES: Record<WorkoutType, { proteinMult: number; carbMult: number; fatMult: number }> = {
  hiit: { proteinMult: 1.8, carbMult: 0.45, fatMult: 0.25 },
  cardio: { proteinMult: 1.4, carbMult: 0.50, fatMult: 0.25 },
  power: { proteinMult: 2.0, carbMult: 0.40, fatMult: 0.30 },
  strength: { proteinMult: 2.2, carbMult: 0.35, fatMult: 0.30 },
  mobility: { proteinMult: 1.2, carbMult: 0.45, fatMult: 0.30 },
  interval: { proteinMult: 1.6, carbMult: 0.48, fatMult: 0.27 },
};

// Goal-based calorie adjustments
const GOAL_CALORIE_ADJUSTMENTS: Record<string, number> = {
  lose_weight: -500,
  build_muscle: 300,
  maintain: 0,
  improve_endurance: 200,
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function getWeekStartDate(): string {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = now.getDate() - dayOfWeek;
  const sunday = new Date(now.setDate(diff));
  sunday.setHours(0, 0, 0, 0);
  return sunday.toISOString();
}

function getTodayDayIndex(): number {
  return new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
}

function isCurrentWeek(weekStartDate: string): boolean {
  const currentWeekStart = getWeekStartDate();
  return weekStartDate === currentWeekStart;
}

function getDateForDayIndex(weekStartDate: string, dayIndex: number): Date {
  const startDate = new Date(weekStartDate);
  const targetDate = new Date(startDate);
  targetDate.setDate(startDate.getDate() + dayIndex);
  return targetDate;
}

function formatDate(date: Date): string {
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

function generateExercisesForDay(
  muscleGroups: MuscleGroup[],
  workoutTypes: WorkoutType | WorkoutType[],
  intensity: Intensity,
  duration: number
): Exercise[] {
  const primaryType = Array.isArray(workoutTypes) ? workoutTypes[0] : workoutTypes;
  const allTypes = Array.isArray(workoutTypes) ? workoutTypes : [workoutTypes];

  // Get timing for the primary workout type
  const timing = TIMING_BY_WORKOUT_TYPE[primaryType];
  const exerciseTime = timing.workDuration + timing.restDuration;
  const warmupTime = 3 * 30;
  const cooldownTime = 3 * 30;
  const mainWorkoutTime = (duration * 60) - warmupTime - cooldownTime;
  const numMainExercises = Math.max(4, Math.min(8, Math.floor(mainWorkoutTime / exerciseTime)));

  // Get warmup exercises
  const warmupExercises = EXERCISES.filter(
    (ex) => ex.category === 'warmup' && ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
  );
  const selectedWarmup = shuffleArray(warmupExercises).slice(0, 3);

  // Get main exercises - check if ANY of the selected types match
  // Compatibility map for workout types
  const compatibleTypes: Record<WorkoutType, WorkoutType[]> = {
    hiit: ['hiit', 'interval', 'power', 'cardio'],
    cardio: ['cardio', 'hiit', 'interval'],
    power: ['power', 'strength', 'hiit', 'interval'],
    strength: ['strength', 'power', 'interval'],
    interval: ['interval', 'hiit', 'cardio', 'power', 'strength'],
    mobility: ['mobility']
  };

  // Expand allowed types based on compatibility
  const expandedTypes = new Set<WorkoutType>();
  allTypes.forEach(type => {
    expandedTypes.add(type);
    const compatible = compatibleTypes[type] || [];
    compatible.forEach(t => expandedTypes.add(t));
  });
  const finalAllowedTypes = Array.from(expandedTypes);

  // Get main exercises - check if ANY of the selected types match
  const mainExercises = EXERCISES.filter(
    (ex) =>
      ex.category === 'main' &&
      ex.workoutTypes.some(t => finalAllowedTypes.includes(t)) &&
      ex.intensity.includes(intensity) &&
      ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
  );

  // Select main exercises ensuring coverage of muscle groups
  const selectedMain: Exercise[] = [];
  const usedIds = new Set<string>();

  // First pass: one exercise per muscle group
  for (const mg of muscleGroups) {
    const muscleExercises = mainExercises.filter(
      (ex) => ex.muscleGroups.includes(mg) && !usedIds.has(ex.id)
    );
    if (muscleExercises.length > 0 && selectedMain.length < numMainExercises) {
      const exercise = shuffleArray(muscleExercises)[0];
      selectedMain.push(exercise);
      usedIds.add(exercise.id);
    }
  }

  // Fill remaining slots
  const remaining = mainExercises.filter((ex) => !usedIds.has(ex.id));
  for (const exercise of shuffleArray(remaining)) {
    if (selectedMain.length >= numMainExercises) break;
    selectedMain.push(exercise);
    usedIds.add(exercise.id);
  }

  // Get cooldown exercises
  const cooldownExercises = EXERCISES.filter(
    (ex) => ex.category === 'cooldown' && ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
  );
  const selectedCooldown = shuffleArray(cooldownExercises).slice(0, 3);

  return [...selectedWarmup, ...shuffleArray(selectedMain), ...selectedCooldown];
}

// Optimal muscle group pairings for split routines
const MUSCLE_GROUP_SPLITS: Record<string, MuscleGroup[][]> = {
  push_pull_legs: [
    ['chest', 'front_delts', 'side_delts', 'triceps'], // Push
    ['upper_back', 'lats', 'rear_delts', 'biceps'], // Pull
    ['quads', 'hamstrings', 'glutes', 'calves'], // Legs
  ],
  upper_lower: [
    ['chest', 'upper_back', 'lats', 'front_delts', 'side_delts', 'rear_delts', 'biceps', 'triceps'],
    ['quads', 'hamstrings', 'glutes', 'calves', 'hip_flexors', 'adductors', 'abductors'],
  ],
  full_body: [
    ['chest', 'upper_back', 'quads', 'glutes', 'abs'],
  ],
};

export const useWeeklyPlanStore = create<WeeklyPlanState>((set, get) => ({
  currentPlan: null,
  savedPlans: [],
  planMode: 'auto',

  autoSettings: {
    workoutDays: [1, 2, 4, 5], // Mon, Tue, Thu, Fri
    focusAreas: [], // Empty means full body / no specific restriction
    preferredWorkoutTypes: ['strength', 'hiit'],
    intensity: 'intermediate',
    durationPerDay: 30,
    goal: 'maintain',
  },

  setPlanMode: (mode) => set({ planMode: mode }),

  updateAutoSettings: (settings) =>
    set((state) => ({
      autoSettings: { ...state.autoSettings, ...settings },
    })),

  generateAutoPlan: (userWeight) => {
    const { autoSettings } = get();
    const { workoutDays, focusAreas, preferredWorkoutTypes, intensity, durationPerDay, goal } = autoSettings;

    const days: DayPlan[] = [];
    const workoutTypesCycle = [...preferredWorkoutTypes];
    let workoutTypeIndex = 0;

    // Determine split based on number of workout days
    let muscleGroupRotation: MuscleGroup[][] = [];
    if (workoutDays.length >= 5) {
      muscleGroupRotation = MUSCLE_GROUP_SPLITS.push_pull_legs;
    } else if (workoutDays.length >= 3) {
      muscleGroupRotation = MUSCLE_GROUP_SPLITS.upper_lower;
    } else {
      muscleGroupRotation = MUSCLE_GROUP_SPLITS.full_body;
    }

    let muscleGroupIndex = 0;

    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const isWorkoutDay = workoutDays.includes(dayIndex);

      if (isWorkoutDay) {
        // Get muscle groups for this day
        const baseMuscles = muscleGroupRotation[muscleGroupIndex % muscleGroupRotation.length];
        
        // Use the full split for the day to ensure balanced, comprehensive workouts.
        // Previously this filtered by 'focusAreas', but without a UI to select them, 
        // it arbitrarily restricted workouts to a small subset of muscles.
        const finalMuscles = baseMuscles;

        // Get workout type for this day
        const workoutType = workoutTypesCycle[workoutTypeIndex % workoutTypesCycle.length];

        // Generate exercises
        const exercises = generateExercisesForDay(
          finalMuscles,
          [workoutType], // Pass as array
          intensity,
          durationPerDay
        );

        days.push({
          dayIndex,
          isRestDay: false,
          muscleGroups: finalMuscles,
          workoutType,
          workoutTypes: [workoutType],
          intensity,
          duration: durationPerDay,
          exercises,
          isCompleted: false,
        });

        muscleGroupIndex++;
        workoutTypeIndex++;
      } else {
        // Rest day
        days.push({
          dayIndex,
          isRestDay: true,
          muscleGroups: [],
          workoutType: 'mobility',
          workoutTypes: ['mobility'],
          intensity: 'beginner',
          duration: 0,
          exercises: [],
          isCompleted: false,
        });
      }
    }

    const plan: WeeklyPlan = {
      id: Date.now().toString(),
      weekStartDate: getWeekStartDate(),
      days,
      createdAt: new Date().toISOString(),
      name: 'New Weekly Plan',
    };

    set({ currentPlan: plan });
    
    // Save to AsyncStorage
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(plan)).catch(console.error);
  },

  createEmptyPlan: () => {
    const days: DayPlan[] = Array.from({ length: 7 }, (_, dayIndex) => ({
      dayIndex,
      isRestDay: true,
      muscleGroups: [],
      workoutType: 'strength',
      workoutTypes: ['strength'],
      intensity: 'intermediate',
      duration: 30,
      exercises: [],
      isCompleted: false,
    }));

    const plan: WeeklyPlan = {
      id: Date.now().toString(),
      weekStartDate: getWeekStartDate(),
      days,
      createdAt: new Date().toISOString(),
      name: 'Custom Plan',
    };

    set({ currentPlan: plan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(plan)).catch(console.error);
  },

  updateDayPlan: (dayIndex, updates) => {
    const { currentPlan } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    // Helper to ensure workoutTypes matches workoutType if only one is updated
    let refinedUpdates = { ...updates };
    if (updates.workoutType && !updates.workoutTypes) {
        refinedUpdates.workoutTypes = [updates.workoutType];
    }
    
    newDays[dayIndex] = { ...newDays[dayIndex], ...refinedUpdates };

    // If muscle groups or workout type changed, regenerate exercises
    if (updates.muscleGroups || updates.workoutType || updates.workoutTypes || updates.intensity || updates.duration) {
      const day = newDays[dayIndex];
      if (!day.isRestDay && day.muscleGroups.length > 0) {
        // Use workoutTypes if available (Combo), otherwise fallback to single type
        const typesToUse = day.workoutTypes && day.workoutTypes.length > 0 
          ? day.workoutTypes 
          : [day.workoutType];

        day.exercises = generateExercisesForDay(
          day.muscleGroups,
          typesToUse,
          day.intensity,
          day.duration
        );
      }
    }

    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  setDayExercises: (dayIndex, exercises) => {
    const { currentPlan } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    newDays[dayIndex] = { ...newDays[dayIndex], exercises };
    
    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  toggleRestDay: (dayIndex) => {
    const { currentPlan, autoSettings } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    const day = newDays[dayIndex];
    
    if (day.isRestDay) {
      // Make it a workout day
      const primaryType = autoSettings.preferredWorkoutTypes[0] || 'strength';
      newDays[dayIndex] = {
        ...day,
        isRestDay: false,
        muscleGroups: ['chest', 'upper_back', 'quads'],
        workoutType: primaryType,
        workoutTypes: [primaryType],
        intensity: autoSettings.intensity,
        duration: autoSettings.durationPerDay,
        exercises: generateExercisesForDay(
          ['chest', 'upper_back', 'quads'],
          [primaryType],
          autoSettings.intensity,
          autoSettings.durationPerDay
        ),
      };
    } else {
      // Make it a rest day
      newDays[dayIndex] = {
        ...day,
        isRestDay: true,
        muscleGroups: [],
        duration: 0,
        exercises: [],
      };
    }

    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  savePlan: async (name) => {
    const { currentPlan, savedPlans } = get();
    if (!currentPlan) return;

    const planToSave = { ...currentPlan, name };
    const existingIndex = savedPlans.findIndex((p) => p.id === planToSave.id);

    let newPlans: WeeklyPlan[];
    if (existingIndex >= 0) {
      newPlans = [...savedPlans];
      newPlans[existingIndex] = planToSave;
    } else {
      newPlans = [planToSave, ...savedPlans];
    }

    try {
      await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(newPlans));
      set({ savedPlans: newPlans, currentPlan: planToSave });
    } catch (error) {
      console.error('Failed to save plan:', error);
    }
  },

  loadPlans: async () => {
    try {
      const stored = await AsyncStorage.getItem(PLANS_KEY);
      if (stored) {
        set({ savedPlans: JSON.parse(stored) });
      }
    } catch (error) {
      console.error('Failed to load plans:', error);
    }
  },

  loadPlan: (planId) => {
    const { savedPlans } = get();
    const plan = savedPlans.find((p) => p.id === planId);
    if (plan) {
      set({ currentPlan: plan });
      AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(plan)).catch(console.error);
    }
  },

  deletePlan: async (planId) => {
    const { savedPlans, currentPlan } = get();
    const newPlans = savedPlans.filter((p) => p.id !== planId);

    try {
      await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(newPlans));
      set({
        savedPlans: newPlans,
        currentPlan: currentPlan?.id === planId ? null : currentPlan,
      });
    } catch (error) {
      console.error('Failed to delete plan:', error);
    }
  },

  markDayCompleted: (dayIndex) => {
    const { currentPlan } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    newDays[dayIndex] = { ...newDays[dayIndex], isCompleted: true };
    
    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  exportToCalendar: async () => {
    const { currentPlan } = get();
    if (!currentPlan) return false;

    try {
      // Request permissions
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      const remindersStatus = await Calendar.requestRemindersPermissionsAsync();
      
      if (status !== 'granted') {
        return false;
      }

      // Get or create calendar
      let calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      let calendarId: string;

      if (Platform.OS === 'ios') {
        const defaultCalendar = calendars.find((c) => c.allowsModifications);
        calendarId = defaultCalendar?.id || calendars[0]?.id;
      } else {
        // Android
        // 1. Try to find existing app calendar
        const fitAssistCalendar = calendars.find((c) => c.title === 'FitAssist Workouts' && c.accessLevel === Calendar.CalendarAccessLevel.OWNER);
        
        if (fitAssistCalendar) {
          calendarId = fitAssistCalendar.id;
        } else {
          // 2. Create new calendar
          // Find a valid source (account) to attach the calendar to
          let defaultSource = calendars.find(c => c.source.name === 'Gmail' || c.source.type === 'com.google')?.source;
          
          if (!defaultSource) {
             // Fallback to any available source if no Google one found
             defaultSource = calendars.find(c => c.accessLevel === Calendar.CalendarAccessLevel.OWNER)?.source || calendars[0]?.source;
          }

          if (!defaultSource) {
            console.error('No calendar source found');
            // Last ditch effort: try to use the device's default calendar ID directly if we can't create one
            // But we can't get "default" ID easily.
            return false;
          }

          try {
            calendarId = await Calendar.createCalendarAsync({
              title: 'FitAssist Workouts',
              color: '#4ECDC4',
              entityType: Calendar.EntityTypes.EVENT,
              sourceId: defaultSource.id,
              source: defaultSource,
              name: 'fitassist',
              ownerAccount: 'personal',
              accessLevel: Calendar.CalendarAccessLevel.OWNER,
            });
          } catch (createError) {
            console.warn('Failed to create custom calendar, trying to use default existing one', createError);
            // Fallback: Use the first writable calendar found
            const writable = calendars.find(c => c.accessLevel === Calendar.CalendarAccessLevel.OWNER || c.accessLevel === Calendar.CalendarAccessLevel.EDITOR);
            if (writable) {
                calendarId = writable.id;
            } else {
                return false;
            }
          }
        }
      }

      // Create events for each workout day
      const weekStart = new Date(currentPlan.weekStartDate);

      for (let dayIndex = 0; dayIndex < currentPlan.days.length; dayIndex++) {
        const day = currentPlan.days[dayIndex];
        if (day.isRestDay) continue;

        const eventDate = new Date(weekStart);
        eventDate.setDate(eventDate.getDate() + dayIndex);
        eventDate.setHours(9, 0, 0, 0); // Default to 9 AM

        const endDate = new Date(eventDate);
        endDate.setMinutes(endDate.getMinutes() + day.duration);

        const muscleNames = day.muscleGroups
          .slice(0, 3)
          .map((mg) => MUSCLE_GROUP_DISPLAY[mg]?.name || mg)
          .join(', ');

        const workoutTypes = day.workoutTypes && day.workoutTypes.length > 1
          ? day.workoutTypes.map(t => t.toUpperCase()).join(' + ')
          : day.workoutType.toUpperCase();

        await Calendar.createEventAsync(calendarId, {
          title: `💪 ${workoutTypes} Workout`,
          notes: `Muscles: ${muscleNames}
Duration: ${day.duration} min
Intensity: ${day.intensity}

Exercises:
${day.exercises.map((e) => `• ${e.name}`).join('\n')}`,
          startDate: eventDate,
          endDate: endDate,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          alarms: [{ relativeOffset: -30 }], // 30 min reminder
        });
      }

      return true;
    } catch (error) {
      console.error('Failed to export to calendar:', error);
      return false;
    }
  },

  getDayMacros: (dayIndex: number, userWeight: number, userGoal: string) => MacroRecommendation;
  getWeeklyMacros: (userWeight: number, userGoal: string) => MacroRecommendation[];
  
  // Calendar-aware helpers
  getTodayWorkout: () => DayPlan | null;
  isCurrentWeek: () => boolean;
  getTodayDayIndex: () => number;
  getDateForDay: (dayIndex: number) => string; // Returns formatted date like "Feb 10"
}

const PLANS_KEY = 'weekly_plans';
const CURRENT_PLAN_KEY = 'current_plan';

// MET values for calorie calculation
const MET_VALUES: Record<WorkoutType, Record<Intensity, number>> = {
  hiit: { beginner: 8, intermediate: 10, advanced: 12 },
  cardio: { beginner: 5, intermediate: 7, advanced: 9 },
  power: { beginner: 6, intermediate: 8, advanced: 10 },
  strength: { beginner: 4, intermediate: 6, advanced: 8 },
  mobility: { beginner: 2.5, intermediate: 3, advanced: 3.5 },
  interval: { beginner: 6, intermediate: 8, advanced: 10 },
};

// Macro multipliers based on workout type
const MACRO_PROFILES: Record<WorkoutType, { proteinMult: number; carbMult: number; fatMult: number }> = {
  hiit: { proteinMult: 1.8, carbMult: 0.45, fatMult: 0.25 },
  cardio: { proteinMult: 1.4, carbMult: 0.50, fatMult: 0.25 },
  power: { proteinMult: 2.0, carbMult: 0.40, fatMult: 0.30 },
  strength: { proteinMult: 2.2, carbMult: 0.35, fatMult: 0.30 },
  mobility: { proteinMult: 1.2, carbMult: 0.45, fatMult: 0.30 },
  interval: { proteinMult: 1.6, carbMult: 0.48, fatMult: 0.27 },
};

// Goal-based calorie adjustments
const GOAL_CALORIE_ADJUSTMENTS: Record<string, number> = {
  lose_weight: -500,
  build_muscle: 300,
  maintain: 0,
  improve_endurance: 200,
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function getWeekStartDate(): string {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = now.getDate() - dayOfWeek;
  const sunday = new Date(now.setDate(diff));
  sunday.setHours(0, 0, 0, 0);
  return sunday.toISOString();
}

function getTodayDayIndex(): number {
  return new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
}

function isCurrentWeek(weekStartDate: string): boolean {
  const currentWeekStart = getWeekStartDate();
  return weekStartDate === currentWeekStart;
}

function getDateForDayIndex(weekStartDate: string, dayIndex: number): Date {
  const startDate = new Date(weekStartDate);
  const targetDate = new Date(startDate);
  targetDate.setDate(startDate.getDate() + dayIndex);
  return targetDate;
}

function formatDate(date: Date): string {
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

function generateExercisesForDay(
  muscleGroups: MuscleGroup[],
  workoutTypes: WorkoutType | WorkoutType[],
  intensity: Intensity,
  duration: number
): Exercise[] {
  const primaryType = Array.isArray(workoutTypes) ? workoutTypes[0] : workoutTypes;
  const allTypes = Array.isArray(workoutTypes) ? workoutTypes : [workoutTypes];

  // Get timing for the primary workout type
  const timing = TIMING_BY_WORKOUT_TYPE[primaryType];
  const exerciseTime = timing.workDuration + timing.restDuration;
  const warmupTime = 3 * 30;
  const cooldownTime = 3 * 30;
  const mainWorkoutTime = (duration * 60) - warmupTime - cooldownTime;
  const numMainExercises = Math.max(4, Math.min(8, Math.floor(mainWorkoutTime / exerciseTime)));

  // Get warmup exercises
  const warmupExercises = EXERCISES.filter(
    (ex) => ex.category === 'warmup' && ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
  );
  const selectedWarmup = shuffleArray(warmupExercises).slice(0, 3);

  // Get main exercises - check if ANY of the selected types match
  // Compatibility map for workout types
  const compatibleTypes: Record<WorkoutType, WorkoutType[]> = {
    hiit: ['hiit', 'interval', 'power', 'cardio'],
    cardio: ['cardio', 'hiit', 'interval'],
    power: ['power', 'strength', 'hiit', 'interval'],
    strength: ['strength', 'power', 'interval'],
    interval: ['interval', 'hiit', 'cardio', 'power', 'strength'],
    mobility: ['mobility']
  };

  // Expand allowed types based on compatibility
  const expandedTypes = new Set<WorkoutType>();
  allTypes.forEach(type => {
    expandedTypes.add(type);
    const compatible = compatibleTypes[type] || [];
    compatible.forEach(t => expandedTypes.add(t));
  });
  const finalAllowedTypes = Array.from(expandedTypes);

  // Get main exercises - check if ANY of the selected types match
  const mainExercises = EXERCISES.filter(
    (ex) =>
      ex.category === 'main' &&
      ex.workoutTypes.some(t => finalAllowedTypes.includes(t)) &&
      ex.intensity.includes(intensity) &&
      ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
  );

  // Select main exercises ensuring coverage of muscle groups
  const selectedMain: Exercise[] = [];
  const usedIds = new Set<string>();

  // First pass: one exercise per muscle group
  for (const mg of muscleGroups) {
    const muscleExercises = mainExercises.filter(
      (ex) => ex.muscleGroups.includes(mg) && !usedIds.has(ex.id)
    );
    if (muscleExercises.length > 0 && selectedMain.length < numMainExercises) {
      const exercise = shuffleArray(muscleExercises)[0];
      selectedMain.push(exercise);
      usedIds.add(exercise.id);
    }
  }

  // Fill remaining slots
  const remaining = mainExercises.filter((ex) => !usedIds.has(ex.id));
  for (const exercise of shuffleArray(remaining)) {
    if (selectedMain.length >= numMainExercises) break;
    selectedMain.push(exercise);
    usedIds.add(exercise.id);
  }

  // Get cooldown exercises
  const cooldownExercises = EXERCISES.filter(
    (ex) => ex.category === 'cooldown' && ex.muscleGroups.some((mg) => muscleGroups.includes(mg))
  );
  const selectedCooldown = shuffleArray(cooldownExercises).slice(0, 3);

  return [...selectedWarmup, ...shuffleArray(selectedMain), ...selectedCooldown];
}

// Optimal muscle group pairings for split routines
const MUSCLE_GROUP_SPLITS: Record<string, MuscleGroup[][]> = {
  push_pull_legs: [
    ['chest', 'front_delts', 'side_delts', 'triceps'], // Push
    ['upper_back', 'lats', 'rear_delts', 'biceps'], // Pull
    ['quads', 'hamstrings', 'glutes', 'calves'], // Legs
  ],
  upper_lower: [
    ['chest', 'upper_back', 'lats', 'front_delts', 'side_delts', 'rear_delts', 'biceps', 'triceps'],
    ['quads', 'hamstrings', 'glutes', 'calves', 'hip_flexors', 'adductors', 'abductors'],
  ],
  full_body: [
    ['chest', 'upper_back', 'quads', 'glutes', 'abs'],
  ],
};

export const useWeeklyPlanStore = create<WeeklyPlanState>((set, get) => ({
  currentPlan: null,
  savedPlans: [],
  planMode: 'auto',

  autoSettings: {
    workoutDays: [1, 2, 4, 5], // Mon, Tue, Thu, Fri
    focusAreas: [], // Empty means full body / no specific restriction
    preferredWorkoutTypes: ['strength', 'hiit'],
    intensity: 'intermediate',
    durationPerDay: 30,
    goal: 'maintain',
  },

  setPlanMode: (mode) => set({ planMode: mode }),

  updateAutoSettings: (settings) =>
    set((state) => ({
      autoSettings: { ...state.autoSettings, ...settings },
    })),

  generateAutoPlan: (userWeight) => {
    const { autoSettings } = get();
    const { workoutDays, focusAreas, preferredWorkoutTypes, intensity, durationPerDay, goal } = autoSettings;

    const days: DayPlan[] = [];
    const workoutTypesCycle = [...preferredWorkoutTypes];
    let workoutTypeIndex = 0;

    // Determine split based on number of workout days
    let muscleGroupRotation: MuscleGroup[][] = [];
    if (workoutDays.length >= 5) {
      muscleGroupRotation = MUSCLE_GROUP_SPLITS.push_pull_legs;
    } else if (workoutDays.length >= 3) {
      muscleGroupRotation = MUSCLE_GROUP_SPLITS.upper_lower;
    } else {
      muscleGroupRotation = MUSCLE_GROUP_SPLITS.full_body;
    }

    let muscleGroupIndex = 0;

    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const isWorkoutDay = workoutDays.includes(dayIndex);

      if (isWorkoutDay) {
        // Get muscle groups for this day
        const baseMuscles = muscleGroupRotation[muscleGroupIndex % muscleGroupRotation.length];
        
        // Use the full split for the day to ensure balanced, comprehensive workouts.
        // Previously this filtered by 'focusAreas', but without a UI to select them, 
        // it arbitrarily restricted workouts to a small subset of muscles.
        const finalMuscles = baseMuscles;

        // Get workout type for this day
        const workoutType = workoutTypesCycle[workoutTypeIndex % workoutTypesCycle.length];

        // Generate exercises
        const exercises = generateExercisesForDay(
          finalMuscles,
          [workoutType], // Pass as array
          intensity,
          durationPerDay
        );

        days.push({
          dayIndex,
          isRestDay: false,
          muscleGroups: finalMuscles,
          workoutType,
          workoutTypes: [workoutType],
          intensity,
          duration: durationPerDay,
          exercises,
          isCompleted: false,
        });

        muscleGroupIndex++;
        workoutTypeIndex++;
      } else {
        // Rest day
        days.push({
          dayIndex,
          isRestDay: true,
          muscleGroups: [],
          workoutType: 'mobility',
          workoutTypes: ['mobility'],
          intensity: 'beginner',
          duration: 0,
          exercises: [],
          isCompleted: false,
        });
      }
    }

    const plan: WeeklyPlan = {
      id: Date.now().toString(),
      weekStartDate: getWeekStartDate(),
      days,
      createdAt: new Date().toISOString(),
      name: 'New Weekly Plan',
    };

    set({ currentPlan: plan });
    
    // Save to AsyncStorage
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(plan)).catch(console.error);
  },

  createEmptyPlan: () => {
    const days: DayPlan[] = Array.from({ length: 7 }, (_, dayIndex) => ({
      dayIndex,
      isRestDay: true,
      muscleGroups: [],
      workoutType: 'strength',
      workoutTypes: ['strength'],
      intensity: 'intermediate',
      duration: 30,
      exercises: [],
      isCompleted: false,
    }));

    const plan: WeeklyPlan = {
      id: Date.now().toString(),
      weekStartDate: getWeekStartDate(),
      days,
      createdAt: new Date().toISOString(),
      name: 'Custom Plan',
    };

    set({ currentPlan: plan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(plan)).catch(console.error);
  },

  updateDayPlan: (dayIndex, updates) => {
    const { currentPlan } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    // Helper to ensure workoutTypes matches workoutType if only one is updated
    let refinedUpdates = { ...updates };
    if (updates.workoutType && !updates.workoutTypes) {
        refinedUpdates.workoutTypes = [updates.workoutType];
    }
    
    newDays[dayIndex] = { ...newDays[dayIndex], ...refinedUpdates };

    // If muscle groups or workout type changed, regenerate exercises
    if (updates.muscleGroups || updates.workoutType || updates.workoutTypes || updates.intensity || updates.duration) {
      const day = newDays[dayIndex];
      if (!day.isRestDay && day.muscleGroups.length > 0) {
        // Use workoutTypes if available (Combo), otherwise fallback to single type
        const typesToUse = day.workoutTypes && day.workoutTypes.length > 0 
          ? day.workoutTypes 
          : [day.workoutType];

        day.exercises = generateExercisesForDay(
          day.muscleGroups,
          typesToUse,
          day.intensity,
          day.duration
        );
      }
    }

    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  setDayExercises: (dayIndex, exercises) => {
    const { currentPlan } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    newDays[dayIndex] = { ...newDays[dayIndex], exercises };
    
    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  toggleRestDay: (dayIndex) => {
    const { currentPlan, autoSettings } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    const day = newDays[dayIndex];
    
    if (day.isRestDay) {
      // Make it a workout day
      const primaryType = autoSettings.preferredWorkoutTypes[0] || 'strength';
      newDays[dayIndex] = {
        ...day,
        isRestDay: false,
        muscleGroups: ['chest', 'upper_back', 'quads'],
        workoutType: primaryType,
        workoutTypes: [primaryType],
        intensity: autoSettings.intensity,
        duration: autoSettings.durationPerDay,
        exercises: generateExercisesForDay(
          ['chest', 'upper_back', 'quads'],
          [primaryType],
          autoSettings.intensity,
          autoSettings.durationPerDay
        ),
      };
    } else {
      // Make it a rest day
      newDays[dayIndex] = {
        ...day,
        isRestDay: true,
        muscleGroups: [],
        duration: 0,
        exercises: [],
      };
    }

    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  savePlan: async (name) => {
    const { currentPlan, savedPlans } = get();
    if (!currentPlan) return;

    const planToSave = { ...currentPlan, name };
    const existingIndex = savedPlans.findIndex((p) => p.id === planToSave.id);

    let newPlans: WeeklyPlan[];
    if (existingIndex >= 0) {
      newPlans = [...savedPlans];
      newPlans[existingIndex] = planToSave;
    } else {
      newPlans = [planToSave, ...savedPlans];
    }

    try {
      await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(newPlans));
      set({ savedPlans: newPlans, currentPlan: planToSave });
    } catch (error) {
      console.error('Failed to save plan:', error);
    }
  },

  loadPlans: async () => {
    try {
      const stored = await AsyncStorage.getItem(PLANS_KEY);
      if (stored) {
        set({ savedPlans: JSON.parse(stored) });
      }
    } catch (error) {
      console.error('Failed to load plans:', error);
    }
  },

  loadPlan: (planId) => {
    const { savedPlans } = get();
    const plan = savedPlans.find((p) => p.id === planId);
    if (plan) {
      set({ currentPlan: plan });
      AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(plan)).catch(console.error);
    }
  },

  deletePlan: async (planId) => {
    const { savedPlans, currentPlan } = get();
    const newPlans = savedPlans.filter((p) => p.id !== planId);

    try {
      await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(newPlans));
      set({
        savedPlans: newPlans,
        currentPlan: currentPlan?.id === planId ? null : currentPlan,
      });
    } catch (error) {
      console.error('Failed to delete plan:', error);
    }
  },

  markDayCompleted: (dayIndex) => {
    const { currentPlan } = get();
    if (!currentPlan) return;

    const newDays = [...currentPlan.days];
    newDays[dayIndex] = { ...newDays[dayIndex], isCompleted: true };
    
    const newPlan = { ...currentPlan, days: newDays };
    set({ currentPlan: newPlan });
    AsyncStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(newPlan)).catch(console.error);
  },

  exportToCalendar: async () => {
    const { currentPlan } = get();
    if (!currentPlan) return false;

    try {
      // Request permissions
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== 'granted') {
        return false;
      }

      // Get or create calendar
      let calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      let calendarId: string;

      if (Platform.OS === 'ios') {
        const defaultCalendar = calendars.find((c) => c.allowsModifications);
        calendarId = defaultCalendar?.id || calendars[0]?.id;
      } else {
        // Android
        const fitAssistCalendar = calendars.find((c) => c.title === 'FitAssist Workouts');
        if (fitAssistCalendar) {
          calendarId = fitAssistCalendar.id;
        } else {
          // Create new calendar for Android
          const defaultSource = calendars.find(c => c.source.type === 'com.google')?.source || calendars[0]?.source;
          if (!defaultSource) {
            console.error('No calendar source found');
            return false;
          }
          calendarId = await Calendar.createCalendarAsync({
            title: 'FitAssist Workouts',
            color: '#4ECDC4',
            entityType: Calendar.EntityTypes.EVENT,
            sourceId: defaultSource.id,
            source: defaultSource,
            name: 'fitassist',
            ownerAccount: 'local',
            accessLevel: Calendar.CalendarAccessLevel.OWNER,
          });
        }
      }

      // Create events for each workout day
      const weekStart = new Date(currentPlan.weekStartDate);

      for (let dayIndex = 0; dayIndex < currentPlan.days.length; dayIndex++) {
        const day = currentPlan.days[dayIndex];
        if (day.isRestDay) continue;

        const eventDate = new Date(weekStart);
        eventDate.setDate(eventDate.getDate() + dayIndex);
        eventDate.setHours(9, 0, 0, 0); // Default to 9 AM

        const endDate = new Date(eventDate);
        endDate.setMinutes(endDate.getMinutes() + day.duration);

        const muscleNames = day.muscleGroups
          .slice(0, 3)
          .map((mg) => MUSCLE_GROUP_DISPLAY[mg].name)
          .join(', ');

        const workoutTypes = day.workoutTypes && day.workoutTypes.length > 1
          ? day.workoutTypes.map(t => t.toUpperCase()).join(' + ')
          : day.workoutType.toUpperCase();

        await Calendar.createEventAsync(calendarId, {
          title: `💪 ${workoutTypes} Workout`,
          notes: `Muscles: ${muscleNames}\nDuration: ${day.duration} min\nIntensity: ${day.intensity}\n\nExercises:\n${day.exercises.map((e) => `• ${e.name}`).join('\n')}`,
          startDate: eventDate,
          endDate: endDate,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          alarms: [{ relativeOffset: -30 }], // 30 min reminder
        });
      }

      return true;
    } catch (error) {
      console.error('Failed to export to calendar:', error);
      return false;
    }
  },

  getDayMacros: (dayIndex, userWeight, userGoal) => {
    const { currentPlan } = get();
    if (!currentPlan) {
      return { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 25, water: 2 };
    }

    const day = currentPlan.days[dayIndex];

    // Base metabolic rate (simplified Harris-Benedict)
    const bmr = userWeight * 24; // Rough estimate

    // Activity multiplier
    let activityMultiplier = 1.2; // Sedentary base

    if (!day.isRestDay) {
      const met = MET_VALUES[day.workoutType][day.intensity];
      const exerciseCalories = met * userWeight * (day.duration / 60);
      activityMultiplier = 1.2 + (exerciseCalories / bmr) * 0.5;
    }

    // Calculate TDEE
    let tdee = bmr * activityMultiplier;

    // Apply goal adjustment
    tdee += GOAL_CALORIE_ADJUSTMENTS[userGoal] || 0;

    // Get macro profile based on workout type (or default for rest days)
    const macroProfile = day.isRestDay
      ? { proteinMult: 1.4, carbMult: 0.40, fatMult: 0.30 }
      : MACRO_PROFILES[day.workoutType];

    // Calculate macros
    const protein = Math.round(userWeight * macroProfile.proteinMult);
    const proteinCalories = protein * 4;
    const remainingCalories = tdee - proteinCalories;
    const carbCalories = remainingCalories * (macroProfile.carbMult / (macroProfile.carbMult + macroProfile.fatMult));
    const fatCalories = remainingCalories - carbCalories;

    const carbs = Math.round(carbCalories / 4);
    const fats = Math.round(fatCalories / 9);

    // Fiber and water recommendations
    const fiber = Math.round(tdee / 100); // ~25-35g for 2500-3500 cal
    const water = day.isRestDay ? 2 : 2.5 + (day.duration / 60) * 0.5;

    return {
      calories: Math.round(tdee),
      protein,
      carbs,
      fats,
      fiber: Math.min(Math.max(fiber, 25), 40),
      water: Math.round(water * 10) / 10,
    };
  },

  getWeeklyMacros: (userWeight, userGoal) => {
    const { getDayMacros } = get();
    return Array.from({ length: 7 }, (_, i) => getDayMacros(i, userWeight, userGoal));
  },
  
  // Calendar-aware helpers
  getTodayWorkout: () => {
    const { currentPlan } = get();
    if (!currentPlan) return null;
    
    // Check if the plan is for the current week
    if (!isCurrentWeek(currentPlan.weekStartDate)) return null;
    
    const todayIndex = getTodayDayIndex();
    return currentPlan.days[todayIndex];
  },
  
  isCurrentWeek: () => {
    const { currentPlan } = get();
    if (!currentPlan) return false;
    return isCurrentWeek(currentPlan.weekStartDate);
  },
  
  getTodayDayIndex: () => {
    return getTodayDayIndex();
  },
  
  getDateForDay: (dayIndex: number) => {
    const { currentPlan } = get();
    if (!currentPlan) return '';
    const date = getDateForDayIndex(currentPlan.weekStartDate, dayIndex);
    return formatDate(date);
  },
  
  // Load current plan from storage on init
  loadCurrentPlan: async () => {
    try {
      const data = await AsyncStorage.getItem(CURRENT_PLAN_KEY);
      if (data) {
        set({ currentPlan: JSON.parse(data) });
      }
    } catch (error) {
      console.error('Failed to load current plan:', error);
    }
  },
}));
