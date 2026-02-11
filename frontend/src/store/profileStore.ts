import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WorkoutType, Intensity } from '../data/exerciseDatabase';

export interface UserProfile {
  name: string;
  age: number | null;
  height: number | null; // in cm
  weight: number | null; // in kg
  gender: 'male' | 'female' | 'other' | null;
    dietaryPreference: 'none' | 'vegan' | 'vegetarian' | 'pescatarian';
  fitnessGoal: 'lose_weight' | 'build_muscle' | 'build_strength' | 'maintain' | 'improve_endurance' | null;
  avatar: string | null; // base64 image
  customMotivationalMessages: string[];
  reminderEnabled: boolean;
  reminderTime: string; // HH:MM format
  reminderDays: number[]; // 0=Sunday, 1=Monday, etc.
}

export interface WeightEntry {
  date: string;
  weight: number;
}

interface ProfileState {
  profile: UserProfile;
  isProfileComplete: boolean;
  weightHistory: WeightEntry[];
  
  // Actions
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  loadProfile: () => Promise<void>;
  clearProfile: () => Promise<void>;
  setAvatar: (base64: string | null) => Promise<void>;
  addCustomMessage: (message: string) => Promise<void>;
  removeCustomMessage: (index: number) => Promise<void>;
  addWeightEntry: (weight: number) => Promise<void>;
  loadWeightHistory: () => Promise<void>;
  
  // Calculations
  getBMI: () => number | null;
  getBMICategory: () => string;
  getCaloriesBurned: (workoutType: WorkoutType, durationMinutes: number, intensity: Intensity) => number;
  getNutritionalAdvice: (workoutType: WorkoutType) => string[];
  getMotivationalPrompt: (context: 'exercise' | 'rest' | 'halfway' | 'almostDone' | 'complete') => string;
}

const PROFILE_KEY = 'user_profile';
const WEIGHT_HISTORY_KEY = 'weight_history';

// MET values for different workout types and intensities
// MET = Metabolic Equivalent of Task
const MET_VALUES: Record<WorkoutType, Record<Intensity, number>> = {
  hiit: { beginner: 8, intermediate: 10, advanced: 12 },
  cardio: { beginner: 5, intermediate: 7, advanced: 9 },
  power: { beginner: 6, intermediate: 8, advanced: 10 },
  strength: { beginner: 4, intermediate: 6, advanced: 8 },
  mobility: { beginner: 2.5, intermediate: 3, advanced: 3.5 },
  interval: { beginner: 6, intermediate: 8, advanced: 10 },
};

// Motivational prompts organized by context
const MOTIVATIONAL_PROMPTS = {
  exercise: [
    "You're crushing it, {name}! Keep that energy up!",
    "Let's go {name}! Show this workout who's boss!",
    "{name}, you're a machine! Don't stop now!",
    "Feel that burn, {name}? That's progress happening!",
    "Amazing form, {name}! You're getting stronger every rep!",
    "{name}, this is YOUR time! Own it!",
    "Push through, {name}! Your future self will thank you!",
    "Yes {name}! That's the spirit! Keep moving!",
    "{name}, you're unstoppable today!",
    "Every second counts, {name}! Make it matter!",
    "Breathe and power through, {name}!",
    "{name}, channel that inner warrior!",
    "This is where champions are made, {name}!",
    "You've got this, {name}! Trust your strength!",
    "{name}, your dedication is inspiring!",
    "Stay focused, {name}! You're doing incredible!",
    "That's it, {name}! Perfect execution!",
    "{name}, remember why you started!",
    "Dig deep, {name}! You're stronger than you think!",
    "Keep that pace, {name}! You're on fire!",
  ],
  rest: [
    "Great work, {name}! Take a breather, you earned it!",
    "Awesome job, {name}! Catch your breath and get ready!",
    "{name}, that was solid! Quick rest, then we go again!",
    "Well done, {name}! Hydrate and recover!",
    "{name}, you're doing amazing! Rest up for the next one!",
    "Fantastic effort, {name}! Shake it out!",
    "That's how it's done, {name}! Quick recovery time!",
    "{name}, breathe deep! You're killing this workout!",
    "Rest well, {name}! The next exercise is waiting for you!",
    "Great set, {name}! Take this moment to recharge!",
    "{name}, use this time wisely - stretch, breathe, focus!",
    "You're making progress, {name}! Feel proud of yourself!",
    "Short break, {name}! You're coming back even stronger!",
    "{name}, sip some water and prepare for more greatness!",
    "Excellent work, {name}! Let those muscles recover!",
  ],
  halfway: [
    "Halfway there, {name}! You're doing incredible!",
    "{name}, you've conquered half! The finish line is in sight!",
    "50% done, {name}! Don't quit on me now!",
    "You're at the peak, {name}! It's all downhill from here!",
    "{name}, halfway point! You're proving you've got what it takes!",
    "Middle of the workout, {name}! Stay strong, stay focused!",
    "Half done, {name}! Imagine how great you'll feel when you finish!",
    "{name}, you've made it this far - no stopping now!",
    "Halfway home, {name}! Keep that momentum going!",
    "You're crushing the halfway mark, {name}! Push through!",
  ],
  almostDone: [
    "Almost there, {name}! Give it everything you've got!",
    "Final stretch, {name}! Finish strong!",
    "{name}, the end is near! Don't hold anything back!",
    "Last push, {name}! You can rest when it's done!",
    "So close, {name}! Empty the tank!",
    "{name}, you're in the home stretch! Make it count!",
    "Nearly finished, {name}! Show me what you're made of!",
    "The finish line is right there, {name}! Sprint to it!",
    "{name}, just a little more! You've come too far to quit!",
    "Final moments, {name}! Leave it all on the floor!",
  ],
  complete: [
    "INCREDIBLE, {name}! You absolutely crushed that workout!",
    "{name}, you're a BEAST! That was amazing!",
    "Workout COMPLETE! {name}, you should be so proud!",
    "YES {name}! You did it! Celebrate that victory!",
    "{name}, that's what dedication looks like! Phenomenal!",
    "CHAMPION status, {name}! You conquered that workout!",
    "Standing ovation for {name}! What a performance!",
    "{name}, you just proved doubters wrong! Unstoppable!",
    "Absolutely LEGENDARY, {name}! You're getting stronger!",
    "{name}, workout demolished! How does victory feel?",
  ],
};

// Nutritional advice by workout type
const NUTRITIONAL_ADVICE: Record<WorkoutType, string[]> = {
  hiit: [
    "Have a light snack with carbs 30-60 min before for energy",
    "Stay well hydrated - HIIT causes significant fluid loss",
    "Post-workout: Consume protein within 30 min for recovery",
    "Avoid heavy meals right before - keep it light",
    "Electrolytes help maintain performance during intense intervals",
  ],
  cardio: [
    "Eat easily digestible carbs 1-2 hours before",
    "Hydrate well throughout the day before cardio",
    "Consider a banana or toast with honey pre-workout",
    "Post-cardio: Replenish glycogen with carbs and protein",
    "If exercising over 60 min, consider sports drinks",
  ],
  power: [
    "Prioritize protein intake for muscle repair",
    "Carbs are crucial for explosive power output",
    "Creatine-rich foods may help (fish, red meat)",
    "Avoid heavy meals - they'll slow you down",
    "Post-workout protein shake is ideal for recovery",
  ],
  strength: [
    "Protein intake is critical - aim for 1.6-2.2g per kg bodyweight",
    "Pre-workout: Complex carbs for sustained energy",
    "Stay hydrated - muscles need water to function",
    "Post-workout: Protein + carbs within 2 hours",
    "Consider branched-chain amino acids (BCAAs)",
  ],
  mobility: [
    "Light eating before - avoid feeling bloated",
    "Stay hydrated for better flexibility",
    "Anti-inflammatory foods help (berries, leafy greens, fish)",
    "Warm herbal tea can aid relaxation and flexibility",
    "Avoid alcohol - it reduces flexibility and recovery",
  ],
};

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  age: null,
  height: null,
  weight: null,
  gender: null,
    dietaryPreference: 'none' | 'vegan' | 'vegetarian' | 'pescatarian';
  fitnessGoal: null,
  dietaryPreference: 'none',
  avatar: null,
  customMotivationalMessages: [],
  reminderEnabled: false,
  reminderTime: '08:00',
  reminderDays: [1, 2, 3, 4, 5], // Mon-Fri by default
};

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: DEFAULT_PROFILE,
  isProfileComplete: false,
  weightHistory: [],

  updateProfile: async (updates) => {
    // Validate inputs
    const validated = { ...updates };
    
    if (validated.age !== null && validated.age !== undefined) {
      validated.age = Math.max(5, Math.min(150, Math.floor(validated.age)));
    }
    
    if (validated.height !== null && validated.height !== undefined) {
      validated.height = Math.max(50, Math.min(300, Math.round(validated.height * 10) / 10));
    }
    
    if (validated.weight !== null && validated.weight !== undefined) {
      validated.weight = Math.max(20, Math.min(500, Math.round(validated.weight * 10) / 10));
    }
    
    const newProfile = { ...get().profile, ...validated };
    const isComplete = !!(
      newProfile.name &&
      newProfile.age &&
      newProfile.height &&
      newProfile.weight
    );
    
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(newProfile));
      set({ profile: newProfile, isProfileComplete: isComplete });
    } catch (error) {
      console.error('Failed to save profile:', error);
      // In production, consider showing user feedback here
    }
  },

  loadProfile: async () => {
    try {
      const stored = await AsyncStorage.getItem(PROFILE_KEY);
      if (stored) {
        const profile = { ...DEFAULT_PROFILE, ...JSON.parse(stored) };
        const isComplete = !!(
          profile.name &&
          profile.age &&
          profile.height &&
          profile.weight
        );
        set({ profile, isProfileComplete: isComplete });
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  },

  clearProfile: async () => {
    try {
      await AsyncStorage.removeItem(PROFILE_KEY);
      await AsyncStorage.removeItem(WEIGHT_HISTORY_KEY);
      set({ profile: DEFAULT_PROFILE, isProfileComplete: false, weightHistory: [] });
    } catch (error) {
      console.error('Failed to clear profile:', error);
    }
  },

  setAvatar: async (base64) => {
    const newProfile = { ...get().profile, avatar: base64 };
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(newProfile));
      set({ profile: newProfile });
    } catch (error) {
      console.error('Failed to save avatar:', error);
    }
  },

  addCustomMessage: async (message) => {
    const profile = get().profile;
    const customMessages = [...profile.customMotivationalMessages, message];
    const newProfile = { ...profile, customMotivationalMessages: customMessages };
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(newProfile));
      set({ profile: newProfile });
    } catch (error) {
      console.error('Failed to save custom message:', error);
    }
  },

  removeCustomMessage: async (index) => {
    const profile = get().profile;
    const customMessages = profile.customMotivationalMessages.filter((_, i) => i !== index);
    const newProfile = { ...profile, customMotivationalMessages: customMessages };
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(newProfile));
      set({ profile: newProfile });
    } catch (error) {
      console.error('Failed to remove custom message:', error);
    }
  },

  addWeightEntry: async (weight) => {
    const entry: WeightEntry = {
      date: new Date().toISOString(),
      weight,
    };
    const newHistory = [entry, ...get().weightHistory].slice(0, 365); // Keep 1 year
    try {
      await AsyncStorage.setItem(WEIGHT_HISTORY_KEY, JSON.stringify(newHistory));
      set({ weightHistory: newHistory });
      // Also update current weight in profile
      await get().updateProfile({ weight });
    } catch (error) {
      console.error('Failed to save weight entry:', error);
    }
  },

  loadWeightHistory: async () => {
    try {
      const stored = await AsyncStorage.getItem(WEIGHT_HISTORY_KEY);
      if (stored) {
        set({ weightHistory: JSON.parse(stored) });
      }
    } catch (error) {
      console.error('Failed to load weight history:', error);
    }
  },

  getBMI: () => {
    const { height, weight } = get().profile;
    if (!height || !weight) return null;
    
    const heightInMeters = height / 100;
    return Number((weight / (heightInMeters * heightInMeters)).toFixed(1));
  },

  getBMICategory: () => {
    const bmi = get().getBMI();
    if (bmi === null) return 'Unknown';
    
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  },

  getCaloriesBurned: (workoutType, durationMinutes, intensity) => {
    const { weight, gender, age } = get().profile;
    // Use user weight or default to 70kg if not set
    const userWeight = weight || 70;
    
    // Safety check for workoutType in MET_VALUES
    if (!MET_VALUES[workoutType]) {
      // Fallback for unknown types or combo types not in map
      // Default to 'cardio' 'intermediate' MET value if missing
      const fallbackMET = 7; 
      return Math.round(fallbackMET * userWeight * (durationMinutes / 60));
    }

    const met = MET_VALUES[workoutType][intensity];
    
    // Basic formula: Calories = MET × weight(kg) × time(hours)
    let calories = met * userWeight * (durationMinutes / 60);
    
    // Adjust for age if available (metabolism slows with age)
    if (age) {
      if (age > 50) calories *= 0.9;
      else if (age > 40) calories *= 0.95;
      else if (age < 25) calories *= 1.05;
    }
    
    // Slight adjustment for gender
    if (gender === 'female') {
      calories *= 0.9; // Women typically burn slightly fewer calories
    }
    
    return Math.round(calories);
  },

  getNutritionalAdvice: (workoutType) => {
    const { dietaryPreference } = get().profile;
    const advice = [...(NUTRITIONAL_ADVICE[workoutType] || [])];
    
    if (dietaryPreference === 'vegan') {
      advice.push("🌱 Vegan Tip: Focus on lentil, tofu, and quinoa sources.");
      advice.push("🌱 Supplement B12 and Iron if needed.");
    } else if (dietaryPreference === 'vegetarian') {
      advice.push("🥚 Vegetarian Tip: Eggs and Greek yogurt are great protein sources.");
    } else if (dietaryPreference === 'pescatarian') {
      advice.push("🐟 Pescatarian Tip: Fatty fish is excellent for Omega-3s.");
    }
    
    return advice;
  },

  getMotivationalPrompt: (context) => {
    const { name, customMotivationalMessages } = get().profile;
    const displayName = name || 'Champion';
    
    // Combine default prompts with custom messages
    const defaultPrompts = MOTIVATIONAL_PROMPTS[context];
    
    // Add custom messages to the pool (they work for any context)
    // Custom messages should use {name} placeholder
    const customWithName = customMotivationalMessages.map(msg => 
      msg.includes('{name}') ? msg : `{name}, ${msg}`
    );
    
    // 30% chance to use custom message if available
    const useCustom = customWithName.length > 0 && Math.random() < 0.3;
    
    let prompt: string;
    if (useCustom) {
      const randomIndex = Math.floor(Math.random() * customWithName.length);
      prompt = customWithName[randomIndex];
    } else {
      const randomIndex = Math.floor(Math.random() * defaultPrompts.length);
      prompt = defaultPrompts[randomIndex];
    }
    
    return prompt.replace(/{name}/g, displayName);
  },
}));
