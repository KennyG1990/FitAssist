import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  TextInput,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWeeklyPlanStore, DayPlan } from '../src/store/weeklyPlanStore';
import { useProfileStore } from '../src/store/profileStore';
import { useWorkoutStore } from '../src/store/workoutStore';
import {
  MuscleGroup,
  WorkoutType,
  Intensity,
  MUSCLE_GROUP_DISPLAY,
  BODY_PARTS,
  getMuscleGroupsByBodyPart,
} from '../src/data/exerciseDatabase';

const { width } = Dimensions.get('window');

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const WORKOUT_TYPES: { type: WorkoutType; label: string; color: string }[] = [
  { type: 'hiit', label: 'HIIT', color: '#FF6B6B' },
  { type: 'cardio', label: 'Cardio', color: '#4ECDC4' },
  { type: 'interval', label: 'Interval', color: '#9B59B6' },
  { type: 'power', label: 'Power', color: '#FFE66D' },
  { type: 'strength', label: 'Strength', color: '#95E1D3' },
  { type: 'mobility', label: 'Mobility', color: '#DDA0DD' },
];

const INTENSITIES: Intensity[] = ['beginner', 'intermediate', 'advanced'];
const DURATIONS = [15, 20, 30, 45, 60];

export default function WeeklyPlanner() {
  const {
    currentPlan,
    savedPlans,
    planMode,
    autoSettings,
    setPlanMode,
    updateAutoSettings,
    generateAutoPlan,
    createEmptyPlan,
    updateDayPlan,
    toggleRestDay,
    savePlan,
    loadPlans,
    loadPlan,
    deletePlan,
    exportToCalendar,
    syncFromCalendar,
    getDayMacros,
    getTodayDayIndex,
    isCurrentWeek,
    getDateForDay,
    loadCurrentPlan,
  } = useWeeklyPlanStore();

  const { profile, loadProfile } = useProfileStore();

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showDayModal, setShowDayModal] = useState(false);
  const [showSavedPlansModal, setShowSavedPlansModal] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
  const [planName, setPlanName] = useState('');
  const [dayWorkoutTypes, setDayWorkoutTypes] = useState<{ [key: number]: WorkoutType[] }>({});
  const [dayIntensities, setDayIntensities] = useState<{ [key: number]: Intensity }>({});
  const [dayDurations, setDayDurations] = useState<{ [key: number]: number }>({});
  const [dayMuscleGroups, setDayMuscleGroups] = useState<{ [key: number]: MuscleGroup[] }>({});
  const [showMuscleSelectorModal, setShowMuscleSelectorModal] = useState(false);
  const [activeMuscleSelectorDay, setActiveMuscleSelectorDay] = useState<number | null>(null);

  useEffect(() => {
    loadProfile();
    loadPlans();
    loadCurrentPlan();
  }, []);

  const handleMuscleGroupToggle = (dayIndex: number, muscle: MuscleGroup) => {
    const currentMuscles = dayMuscleGroups[dayIndex] || [];
    const newMuscles = currentMuscles.includes(muscle)
      ? currentMuscles.filter((m) => m !== muscle)
      : [...currentMuscles, muscle];
    
    if (newMuscles.length === 0) {
      const updated = { ...dayMuscleGroups };
      delete updated[dayIndex];
      setDayMuscleGroups(updated);
    } else {
      setDayMuscleGroups({ ...dayMuscleGroups, [dayIndex]: newMuscles });
    }
  };

  const handleGenerate = () => {
    const weight = profile.weight || 70;
    if (planMode === 'auto') {
      // First generate the base plan
      generateAutoPlan(weight);
      
      // Then apply user customizations after a brief delay to ensure plan is created
      setTimeout(() => {
        // Fix: Get the latest state directly from the store to avoid stale closure issues
        const latestState = useWeeklyPlanStore.getState();
        const latestPlan = latestState.currentPlan;
        
        if (!latestPlan) return;
        
        // Apply custom settings for each day
        autoSettings.workoutDays.forEach((dayIndex) => {
          const customTypes = dayWorkoutTypes[dayIndex];
          const customIntensity = dayIntensities[dayIndex];
          const customDuration = dayDurations[dayIndex];
          const customMuscles = dayMuscleGroups[dayIndex];
          
          // Build update object with user's custom settings
          const updates: any = {};
          
          if (customTypes && customTypes.length > 0) {
            // Store ALL selected types for combo workouts
            updates.workoutTypes = customTypes;
            updates.workoutType = customTypes[0]; // Keep first as primary for display
          }
          
          if (customIntensity) {
            updates.intensity = customIntensity;
          }
          
          if (customDuration) {
            updates.duration = customDuration;
          }
          
          if (customMuscles && customMuscles.length > 0) {
            updates.muscleGroups = customMuscles;
          }
          
          // Apply updates if any customizations exist
          if (Object.keys(updates).length > 0) {
            updateDayPlan(dayIndex, updates);
          }
        });
        
        // Regenerate exercises for days with combo workouts
        setTimeout(() => {
          // Get latest state again to ensure we have the updates from above
          const updatedState = useWeeklyPlanStore.getState();
          const updatedPlan = updatedState.currentPlan;
          
          if (!updatedPlan) return;

          autoSettings.workoutDays.forEach((dayIndex) => {
            const day = updatedPlan.days[dayIndex];
            if (day.workoutTypes && day.workoutTypes.length > 1 && !day.isRestDay) {
              // Generate mixed workout exercises
              generateMixedWorkout(dayIndex, day.workoutTypes, day.muscleGroups, day.intensity, day.duration);
            }
          });
        }, 100);
      }, 200);
    } else {
      createEmptyPlan();
    }
  };
  
  const generateMixedWorkout = (
    dayIndex: number, 
    types: WorkoutType[], 
    muscles: MuscleGroup[], 
    intensity: Intensity, 
    duration: number
  ) => {
    const { EXERCISES, TIMING_BY_WORKOUT_TYPE } = require('../src/data/exerciseDatabase');
    
    // Split duration between workout types
    const timePerType = Math.floor(duration / types.length);
    const warmupTime = 3 * 30; // 3 warmup exercises
    const cooldownTime = 3 * 30;
    
    // Generate warmup (general for all muscle groups)
    const warmupExercises = EXERCISES
      .filter((e: any) => e.muscleGroups.some((m: any) => muscles.includes(m)))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    
    // Generate cooldown (mobility)
    const cooldownExercises = EXERCISES
      .filter((e: any) => e.muscleGroups.some((m: any) => muscles.includes(m)))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    
    // Generate exercises for each type
    const mainExercises: any[] = [];
    types.forEach((type) => {
      const timing = TIMING_BY_WORKOUT_TYPE[type];
      const exerciseTime = timing.workDuration + timing.restDuration;
      const exercisesForType = Math.floor((timePerType * 60 - warmupTime / types.length - cooldownTime / types.length) / exerciseTime);
      const numExercises = Math.max(2, Math.min(5, exercisesForType));
      
      const typeExercises = EXERCISES
        .filter((e: any) => e.muscleGroups.some((m: any) => muscles.includes(m)))
        .sort(() => Math.random() - 0.5)
        .slice(0, numExercises);
      
      mainExercises.push(...typeExercises);
    });
    
    // Update the day with mixed exercises
    const allExercises = [...warmupExercises, ...mainExercises, ...cooldownExercises];
    updateDayPlan(dayIndex, { exercises: allExercises });
  };

  const handleDayTypeSelect = (dayIndex: number, type: WorkoutType) => {
    const currentTypes = dayWorkoutTypes[dayIndex] || [];
    const hasType = currentTypes.includes(type);
    
    if (hasType) {
      // Remove type
      const newTypes = currentTypes.filter(t => t !== type);
      if (newTypes.length === 0) {
        const updated = { ...dayWorkoutTypes };
        delete updated[dayIndex];
        setDayWorkoutTypes(updated);
      } else {
        setDayWorkoutTypes({ ...dayWorkoutTypes, [dayIndex]: newTypes });
      }
    } else {
      // Add type (allow multiple)
      setDayWorkoutTypes({ 
        ...dayWorkoutTypes, 
        [dayIndex]: [...currentTypes, type]
      });
    }
  };

  // Generate encouraging summary
  const getWeeklySummary = () => {
    if (!currentPlan) return '';

    const workoutDays = currentPlan.days.filter(d => !d.isRestDay);
    const restDays = currentPlan.days.filter(d => d.isRestDay);
    const totalMinutes = workoutDays.reduce((sum, d) => sum + d.duration, 0);
    
    // Count workout types - use a more detailed approach
    const typeCounts: { [key: string]: number } = {};
    workoutDays.forEach(day => {
      typeCounts[day.workoutType] = (typeCounts[day.workoutType] || 0) + 1;
    });
    
    // Also check for user's custom selections to provide more accurate summary
    const customSelections: { [key: string]: number } = {};
    Object.entries(dayWorkoutTypes).forEach(([dayIdx, types]) => {
      const dayIndex = parseInt(dayIdx);
      if (workoutDays.some(d => currentPlan.days.indexOf(d) === dayIndex)) {
        types.forEach(type => {
          customSelections[type] = (customSelections[type] || 0) + 1;
        });
      }
    });
    
    // Use custom selections if they exist, otherwise use generated types
    const countsToUse = Object.keys(customSelections).length > 0 ? customSelections : typeCounts;

    // Analyze muscle group coverage
    const allTargetedMuscles = new Set<MuscleGroup>();
    workoutDays.forEach(day => {
      day.muscleGroups.forEach(muscle => allTargetedMuscles.add(muscle));
    });

    const allMuscleGroups: MuscleGroup[] = [
      'chest', 'upper_back', 'lats', 'front_delts', 'side_delts', 'rear_delts',
      'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'lower_back', 
      'transverse_abdominis', 'quads', 'hamstrings', 'glutes', 'calves',
      'hip_flexors', 'adductors', 'abductors'
    ];
    
    const missingMuscles = allMuscleGroups.filter(muscle => 
      !allTargetedMuscles.has(muscle)
    );

    // Build encouraging summary
    let summary = `Great plan! You've got ${workoutDays.length} workout${workoutDays.length !== 1 ? 's' : ''} lined up this week`;
    
    if (totalMinutes > 0) {
      summary += ` for a total of ${totalMinutes} minutes`;
    }
    
    summary += '. ';

    // Describe workout mix
    const types = Object.entries(countsToUse);
    if (types.length === 1) {
      const [type, count] = types[0];
      summary += `You'll be crushing ${count} ${type} session${count !== 1 ? 's' : ''}. `;
    } else if (types.length > 1) {
      summary += `You're mixing it up with `;
      const typeDescriptions = types.map(([type, count]) => 
        `${count} ${type} session${count !== 1 ? 's' : ''}`
      );
      summary += typeDescriptions.slice(0, -1).join(', ');
      if (types.length > 2) summary += ',';
      summary += ` and ${typeDescriptions[typeDescriptions.length - 1]}. `;
    }

    // Missing muscle group recommendations
    if (missingMuscles.length > 0 && missingMuscles.length <= 5) {
      const muscleNames = missingMuscles.map(muscle => 
        MUSCLE_GROUP_DISPLAY[muscle]?.name || muscle
      );
      summary += `Consider adding some ${muscleNames.slice(0, 3).join(', ')} work to round out your routine. `;
    }

    // Rest day encouragement
    if (restDays.length > 0) {
      summary += `You've got ${restDays.length} rest day${restDays.length !== 1 ? 's' : ''} to recover and come back stronger. `;
    }

    // Motivational closing
    const motivations = [
      "Let's make it happen! 💪",
      "You've got this! 🔥",
      "Time to show up for yourself! ⚡",
      "Your future self will thank you! 🌟",
      "Consistency is key—let's go! 🚀",
      "Ready to level up? Let's do it! 💥"
    ];
    summary += motivations[Math.floor(Math.random() * motivations.length)];

    return summary;
  };

  const handleSavePlan = async () => {
    if (planName.trim()) {
      await savePlan(planName.trim());
      setShowSaveModal(false);
      setPlanName('');
      Alert.alert('Success', 'Plan saved successfully!');
    }
  };

  const handleExportCalendar = async () => {
    const success = await exportToCalendar();
    if (success) {
      Alert.alert(
        '📅 Exported!',
        'Your workouts have been added to your calendar. Each event has a unique FitAssist ID so the app can sync only your workout events.',
      );
    } else {
      Alert.alert('Error', 'Failed to export to calendar. Please check permissions.');
    }
  };

  const handleSyncCalendar = async () => {
    Alert.alert(
      '🔄 Sync from Calendar',
      'The app will scan your calendar for FitAssist workout events (identified by their unique task ID) and sync any completion status back. It will NOT read any other calendar events.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sync',
          onPress: async () => {
            const result = await syncFromCalendar();
            if (result.total === 0) {
              Alert.alert('No Workouts Found', 'No FitAssist workout events found in your calendar for this week. Try exporting first.');
            } else {
              Alert.alert(
                '✅ Sync Complete',
                `Synced ${result.synced} of ${result.total} workout events from your calendar.`,
              );
            }
          },
        },
      ],
    );
  };

  const handleDayPress = (dayIndex: number) => {
    setSelectedDayIndex(dayIndex);
    setShowDayModal(true);
  };
  
  const handleStartWorkout = (dayIndex: number) => {
    if (!currentPlan) return;
    
    const day = currentPlan.days[dayIndex];
    if (day.isRestDay) {
      Alert.alert('Rest Day', 'This is a rest day! Take it easy and recover. 😊');
      return;
    }
    
    // Load this day's workout configuration using useWorkoutStore
    useWorkoutStore.setState({ 
      selectedMuscleGroups: day.muscleGroups,
      selectedWorkoutType: day.workoutType,
      selectedIntensity: day.intensity,
      selectedDuration: day.duration
    });
    
    // Construct the generated workout object from the saved day plan
    const { TIMING_BY_WORKOUT_TYPE } = require('../src/data/exerciseDatabase');
    const timing = TIMING_BY_WORKOUT_TYPE[day.workoutType];
    
    // Split exercises into categories
    const warmup = day.exercises.filter(e => e.category === 'warmup');
    const main = day.exercises.filter(e => e.category === 'main');
    const cooldown = day.exercises.filter(e => e.category === 'cooldown');
    
    // Calculate total duration (approximate)
    const totalDuration = 
      warmup.reduce((sum, ex) => sum + (ex.duration || 30), 0) +
      main.length * (timing.workDuration + timing.restDuration) +
      cooldown.reduce((sum, ex) => sum + (ex.duration || 30), 0);

    const generatedWorkout = {
      warmup,
      main,
      cooldown,
      timing,
      totalDuration
    };

    // Use the specific exercises from the plan instead of regenerating
    const { setGeneratedWorkout } = useWorkoutStore.getState();
    setGeneratedWorkout(generatedWorkout);
    
    // Close modal and navigate to preview
    setShowDayModal(false);
    
    setTimeout(() => {
      router.push('/workout-preview');
    }, 100);
  };

  const selectedDay = selectedDayIndex !== null && currentPlan ? currentPlan.days[selectedDayIndex] : null;

  const toggleWorkoutDay = (day: number) => {
    const newDays = autoSettings.workoutDays.includes(day)
      ? autoSettings.workoutDays.filter((d) => d !== day)
      : [...autoSettings.workoutDays, day].sort();
    updateAutoSettings({ workoutDays: newDays });
  };

  const toggleFocusArea = (muscle: MuscleGroup) => {
    const newAreas = autoSettings.focusAreas.includes(muscle)
      ? autoSettings.focusAreas.filter((m) => m !== muscle)
      : [...autoSettings.focusAreas, muscle];
    updateAutoSettings({ focusAreas: newAreas });
  };

  const togglePreferredType = (type: WorkoutType) => {
    const newTypes = autoSettings.preferredWorkoutTypes.includes(type)
      ? autoSettings.preferredWorkoutTypes.filter((t) => t !== type)
      : [...autoSettings.preferredWorkoutTypes, type];
    if (newTypes.length > 0) {
      updateAutoSettings({ preferredWorkoutTypes: newTypes });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Weekly Planner</Text>
          <TouchableOpacity onPress={() => setShowSavedPlansModal(true)} style={styles.savedButton}>
            <Ionicons name="folder-outline" size={24} color="#4ECDC4" />
          </TouchableOpacity>
        </View>

        {/* Mode Toggle */}
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeButton, planMode === 'auto' && styles.modeButtonActive]}
            onPress={() => setPlanMode('auto')}
          >
            <Ionicons name="flash" size={20} color={planMode === 'auto' ? '#121212' : '#666'} />
            <Text style={[styles.modeText, planMode === 'auto' && styles.modeTextActive]}>
              Auto Generate
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, planMode === 'manual' && styles.modeButtonActive]}
            onPress={() => setPlanMode('manual')}
          >
            <Ionicons name="construct" size={20} color={planMode === 'manual' ? '#121212' : '#666'} />
            <Text style={[styles.modeText, planMode === 'manual' && styles.modeTextActive]}>
              Manual Plan
            </Text>
          </TouchableOpacity>
        </View>

        {/* Auto Settings */}
        {planMode === 'auto' && (
          <View style={styles.settingsSection}>
            <Text style={styles.sectionTitle}>Auto-Generate Settings</Text>

            {/* Workout Days */}
            <View style={styles.settingGroup}>
              <Text style={styles.settingLabel}>Workout Days</Text>
              <View style={styles.daysRow}>
                {DAY_NAMES.map((day, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dayChip,
                      autoSettings.workoutDays.includes(index) && styles.dayChipSelected,
                    ]}
                    onPress={() => toggleWorkoutDay(index)}
                  >
                    <Text
                      style={[
                        styles.dayChipText,
                        autoSettings.workoutDays.includes(index) && styles.dayChipTextSelected,
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Preferred Workout Types */}
            <View style={styles.settingGroup}>
              <Text style={styles.settingLabel}>Preferred Workout Types</Text>
              <View style={styles.typesRow}>
                {WORKOUT_TYPES.map(({ type, label, color }) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeChip,
                      autoSettings.preferredWorkoutTypes.includes(type) && {
                        backgroundColor: color,
                        borderColor: color,
                      },
                    ]}
                    onPress={() => togglePreferredType(type)}
                  >
                    <Text
                      style={[
                        styles.typeChipText,
                        autoSettings.preferredWorkoutTypes.includes(type) && styles.typeChipTextSelected,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Intensity */}
            <View style={styles.settingGroup}>
              <Text style={styles.settingLabel}>Intensity</Text>
              <View style={styles.intensityRow}>
                {INTENSITIES.map((intensity) => (
                  <TouchableOpacity
                    key={intensity}
                    style={[
                      styles.intensityChip,
                      autoSettings.intensity === intensity && styles.intensityChipSelected,
                    ]}
                    onPress={() => updateAutoSettings({ intensity })}
                  >
                    <Text
                      style={[
                        styles.intensityChipText,
                        autoSettings.intensity === intensity && styles.intensityChipTextSelected,
                      ]}
                    >
                      {intensity.charAt(0).toUpperCase() + intensity.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Duration Per Day */}
            <View style={styles.settingGroup}>
              <Text style={styles.settingLabel}>Duration Per Workout</Text>
              <View style={styles.durationRow}>
                {DURATIONS.map((duration) => (
                  <TouchableOpacity
                    key={duration}
                    style={[
                      styles.durationChip,
                      autoSettings.durationPerDay === duration && styles.durationChipSelected,
                    ]}
                    onPress={() => updateAutoSettings({ durationPerDay: duration })}
                  >
                    <Text
                      style={[
                        styles.durationChipText,
                        autoSettings.durationPerDay === duration && styles.durationChipTextSelected,
                      ]}
                    >
                      {duration}m
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Customize Each Day */}
            <View style={styles.settingGroup}>
              <View style={styles.settingLabelRow}>
                <Text style={styles.settingLabel}>Customize Each Day (Optional)</Text>
                {(Object.keys(dayWorkoutTypes).length > 0 || 
                  Object.keys(dayIntensities).length > 0 || 
                  Object.keys(dayDurations).length > 0 ||
                  Object.keys(dayMuscleGroups).length > 0) && (
                  <TouchableOpacity onPress={() => {
                    setDayWorkoutTypes({});
                    setDayIntensities({});
                    setDayDurations({});
                    setDayMuscleGroups({});
                  }}>
                    <Text style={styles.clearText}>Clear All</Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.settingHint}>
                Set workout type, intensity, duration, and muscles for each day
              </Text>
              
              {autoSettings.workoutDays.map((dayIndex) => {
                const hasCustomizations = 
                  dayWorkoutTypes[dayIndex]?.length > 0 ||
                  dayIntensities[dayIndex] ||
                  dayDurations[dayIndex] ||
                  dayMuscleGroups[dayIndex]?.length > 0;
                
                return (
                  <View key={dayIndex} style={styles.dayCustomizationCard}>
                    <View style={styles.dayCustomizationHeader}>
                      <Text style={styles.dayCustomizationName}>{FULL_DAY_NAMES[dayIndex]}</Text>
                      {hasCustomizations && (
                        <View style={styles.customizedBadge}>
                          <Ionicons name="checkmark-circle" size={16} color="#4ECDC4" />
                          <Text style={styles.customizedText}>Custom</Text>
                        </View>
                      )}
                    </View>
                    
                    {/* Workout Types */}
                    <View style={styles.dayCustomizationRow}>
                      <Text style={styles.dayCustomizationLabel}>Types:</Text>
                      <View style={styles.dayTypeChips}>
                        {WORKOUT_TYPES.map(({ type, label, color }) => {
                          const isSelected = dayWorkoutTypes[dayIndex]?.includes(type) || false;
                          return (
                            <TouchableOpacity
                              key={type}
                              style={[
                                styles.miniTypeChip,
                                isSelected && {
                                  backgroundColor: color,
                                  borderColor: color,
                                },
                              ]}
                              onPress={() => handleDayTypeSelect(dayIndex, type)}
                            >
                              <Text
                                style={[
                                  styles.miniTypeText,
                                  isSelected && styles.miniTypeTextSelected,
                                ]}
                              >
                                {label === 'Interval' ? 'Int' : label.slice(0, 3)}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                    
                    {/* Intensity */}
                    <View style={styles.dayCustomizationRow}>
                      <Text style={styles.dayCustomizationLabel}>Intensity:</Text>
                      <View style={styles.intensityChips}>
                        {INTENSITIES.map((intensity) => (
                          <TouchableOpacity
                            key={intensity}
                            style={[
                              styles.intensityChipSmall,
                              dayIntensities[dayIndex] === intensity && styles.intensityChipSmallSelected,
                            ]}
                            onPress={() => setDayIntensities({ ...dayIntensities, [dayIndex]: intensity })}
                          >
                            <Text
                              style={[
                                styles.intensityChipSmallText,
                                dayIntensities[dayIndex] === intensity && styles.intensityChipSmallTextSelected,
                              ]}
                            >
                              {intensity.charAt(0).toUpperCase()}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                    
                    {/* Duration */}
                    <View style={styles.dayCustomizationRow}>
                      <Text style={styles.dayCustomizationLabel}>Duration:</Text>
                      <View style={styles.durationChips}>
                        {DURATIONS.map((duration) => (
                          <TouchableOpacity
                            key={duration}
                            style={[
                              styles.durationChipSmall,
                              dayDurations[dayIndex] === duration && styles.durationChipSmallSelected,
                            ]}
                            onPress={() => setDayDurations({ ...dayDurations, [dayIndex]: duration })}
                          >
                            <Text
                              style={[
                                styles.durationChipSmallText,
                                dayDurations[dayIndex] === duration && styles.durationChipSmallTextSelected,
                              ]}
                            >
                              {duration}m
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                    
                    {/* Muscle Groups - Expandable */}
                    <TouchableOpacity 
                      style={styles.muscleGroupsExpander}
                      onPress={() => {
                        setActiveMuscleSelectorDay(dayIndex);
                        setShowMuscleSelectorModal(true);
                      }}
                    >
                      <Text style={styles.muscleGroupsExpanderText}>
                        {dayMuscleGroups[dayIndex]?.length > 0 
                          ? `${dayMuscleGroups[dayIndex].length} muscles selected`
                          : 'Select muscle groups'}
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color="#4ECDC4" />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Generate Button */}
        <TouchableOpacity style={styles.generateButton} onPress={handleGenerate}>
          <Ionicons name="sparkles" size={24} color="#121212" />
          <Text style={styles.generateButtonText}>
            {planMode === 'auto' ? 'Generate Plan' : 'Create Empty Plan'}
          </Text>
        </TouchableOpacity>

        {/* Current Plan Display */}
        {currentPlan && (
          <>
            <View style={styles.planHeader}>
              <Text style={styles.planTitle}>{currentPlan.name}</Text>
              <View style={styles.planActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => {
                    setPlanName(currentPlan.name);
                    setShowSaveModal(true);
                  }}
                >
                  <Ionicons name="save-outline" size={20} color="#4ECDC4" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={handleExportCalendar}>
                  <Ionicons name="calendar-outline" size={20} color="#FFE66D" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={handleSyncCalendar}>
                  <Ionicons name="sync-outline" size={20} color="#A8E6CF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => router.push('/meal-plan' as any)}
                >
                  <Ionicons name="nutrition-outline" size={20} color="#95E1D3" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Weekly Summary in Plain English */}
            <View style={styles.summaryBanner}>
              <Ionicons name="sparkles" size={24} color="#FFE66D" />
              <Text style={styles.summaryText}>{getWeeklySummary()}</Text>
            </View>

            {/* Week Overview */}
            <View style={styles.weekOverview}>
              {currentPlan.days.map((day, index) => {
                const typeColor = day.isRestDay
                  ? '#2D2D2D'
                  : WORKOUT_TYPES.find((t) => t.type === day.workoutType)?.color || '#4ECDC4';
                
                const isToday = isCurrentWeek() && getTodayDayIndex() === index;
                const dateStr = getDateForDay(index);

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dayCard, 
                      { borderColor: isToday ? '#FFE66D' : typeColor },
                      isToday && styles.todayCard
                    ]}
                    onPress={() => handleDayPress(index)}
                  >
                    <View style={styles.dayHeader}>
                      <View>
                        <Text style={styles.dayName}>{DAY_NAMES[index]}</Text>
                        {dateStr && <Text style={styles.dateText}>{dateStr}</Text>}
                      </View>
                      {isToday && (
                        <View style={styles.todayBadge}>
                          <Text style={styles.todayText}>TODAY</Text>
                        </View>
                      )}
                    </View>
                    {day.isRestDay ? (
                      <View style={styles.restDayContent}>
                        <Ionicons name="bed-outline" size={24} color="#666" />
                        <Text style={styles.restText}>Rest</Text>
                      </View>
                    ) : (
                      <View style={styles.workoutDayContent}>
                        {day.workoutTypes && day.workoutTypes.length > 1 ? (
                          // Show multiple type badges for combo workouts
                          <View style={styles.comboTypeBadges}>
                            {day.workoutTypes.map((type, idx) => {
                              const typeInfo = WORKOUT_TYPES.find(t => t.type === type);
                              return (
                                <View 
                                  key={idx}
                                  style={[styles.miniWorkoutTypeBadge, { backgroundColor: typeInfo?.color || '#4ECDC4' }]}
                                >
                                  <Text style={styles.miniWorkoutTypeText}>
                                    {type.slice(0, 3).toUpperCase()}
                                  </Text>
                                </View>
                              );
                            })}
                          </View>
                        ) : (
                          // Show single type badge
                          <View style={[styles.workoutTypeBadge, { backgroundColor: typeColor }]}>
                            <Text style={styles.workoutTypeText}>
                              {day.workoutType.slice(0, 3).toUpperCase()}
                            </Text>
                          </View>
                        )}
                        <Text style={styles.durationText}>{day.duration}m</Text>
                        <Text style={styles.muscleCount}>
                          {day.muscleGroups.length} muscles
                        </Text>
                      </View>
                    )}
                    {day.isCompleted && (
                      <View style={styles.completedBadge}>
                        <Ionicons name="checkmark-circle" size={16} color="#4ECDC4" />
                      </View>
                    )}
                    {day.calendarEventId && !day.isRestDay && (
                      <View style={styles.calendarBadge}>
                        <Ionicons name="calendar" size={11} color="#FFE66D" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Weekly Summary */}
            <View style={styles.weeklySummary}>
              <Text style={styles.summaryTitle}>Weekly Summary</Text>
              <View style={styles.summaryStats}>
                <View style={styles.summaryStat}>
                  <Ionicons name="fitness" size={24} color="#4ECDC4" />
                  <Text style={styles.summaryValue}>
                    {currentPlan.days.filter((d) => !d.isRestDay).length}
                  </Text>
                  <Text style={styles.summaryLabel}>Workouts</Text>
                </View>
                <View style={styles.summaryStat}>
                  <Ionicons name="time" size={24} color="#FFE66D" />
                  <Text style={styles.summaryValue}>
                    {currentPlan.days.reduce((sum, d) => sum + d.duration, 0)}
                  </Text>
                  <Text style={styles.summaryLabel}>Minutes</Text>
                </View>
                <View style={styles.summaryStat}>
                  <Ionicons name="bed" size={24} color="#95E1D3" />
                  <Text style={styles.summaryValue}>
                    {currentPlan.days.filter((d) => d.isRestDay).length}
                  </Text>
                  <Text style={styles.summaryLabel}>Rest Days</Text>
                </View>
              </View>
            </View>
          </>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Day Edit Modal */}
      <Modal visible={showDayModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedDay && selectedDayIndex !== null && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{FULL_DAY_NAMES[selectedDayIndex]}</Text>
                  <TouchableOpacity onPress={() => setShowDayModal(false)}>
                    <Ionicons name="close" size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Rest Day Toggle */}
                <TouchableOpacity
                  style={styles.restDayToggle}
                  onPress={() => toggleRestDay(selectedDayIndex)}
                >
                  <Ionicons
                    name={selectedDay.isRestDay ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={selectedDay.isRestDay ? '#FFE66D' : '#666'}
                  />
                  <Text style={styles.restDayToggleText}>Rest Day</Text>
                </TouchableOpacity>

                {!selectedDay.isRestDay && (
                  <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                    {/* Workout Type */}
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Workout Type</Text>
                      <View style={styles.modalTypesRow}>
                        {WORKOUT_TYPES.map(({ type, label, color }) => (
                          <TouchableOpacity
                            key={type}
                            style={[
                              styles.modalTypeChip,
                              selectedDay.workoutType === type && {
                                backgroundColor: color,
                                borderColor: color,
                              },
                            ]}
                            onPress={() =>
                              updateDayPlan(selectedDayIndex, { workoutType: type })
                            }
                          >
                            <Text
                              style={[
                                styles.modalTypeText,
                                selectedDay.workoutType === type && styles.modalTypeTextSelected,
                              ]}
                            >
                              {label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    {/* Duration */}
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Duration</Text>
                      <View style={styles.modalDurationRow}>
                        {DURATIONS.map((duration) => (
                          <TouchableOpacity
                            key={duration}
                            style={[
                              styles.modalDurationChip,
                              selectedDay.duration === duration && styles.modalDurationChipSelected,
                            ]}
                            onPress={() =>
                              updateDayPlan(selectedDayIndex, { duration })
                            }
                          >
                            <Text
                              style={[
                                styles.modalDurationText,
                                selectedDay.duration === duration && styles.modalDurationTextSelected,
                              ]}
                            >
                              {duration}m
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    {/* Muscle Groups */}
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Target Muscles</Text>
                      {BODY_PARTS.map((bodyPart) => (
                        <View key={bodyPart} style={styles.muscleGroupSection}>
                          <Text style={styles.bodyPartLabel}>{bodyPart}</Text>
                          <View style={styles.muscleChipsRow}>
                            {getMuscleGroupsByBodyPart(bodyPart).map((mg) => (
                              <TouchableOpacity
                                key={mg}
                                style={[
                                  styles.muscleChip,
                                  selectedDay.muscleGroups.includes(mg) && styles.muscleChipSelected,
                                ]}
                                onPress={() => {
                                  const newMuscles = selectedDay.muscleGroups.includes(mg)
                                    ? selectedDay.muscleGroups.filter((m) => m !== mg)
                                    : [...selectedDay.muscleGroups, mg];
                                  updateDayPlan(selectedDayIndex, { muscleGroups: newMuscles });
                                }}
                              >
                                <Text
                                  style={[
                                    styles.muscleChipText,
                                    selectedDay.muscleGroups.includes(mg) && styles.muscleChipTextSelected,
                                  ]}
                                >
                                  {MUSCLE_GROUP_DISPLAY[mg].name}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      ))}
                    </View>

                    {/* Exercises Preview */}
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>
                        Exercises ({selectedDay.exercises.length})
                      </Text>
                      <TouchableOpacity
                        style={styles.viewExercisesButton}
                        onPress={() => {
                          setShowDayModal(false);
                          router.push(`/day-exercises?day=${selectedDayIndex}` as any);
                        }}
                      >
                        <Text style={styles.viewExercisesText}>View & Edit Exercises</Text>
                        <Ionicons name="chevron-forward" size={20} color="#4ECDC4" />
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                )}

                {/* Action Buttons */}
                {!selectedDay?.isRestDay && (
                  <TouchableOpacity
                    style={styles.startWorkoutButton}
                    onPress={() => handleStartWorkout(selectedDayIndex!)}
                  >
                    <Ionicons name="play-circle" size={24} color="#FFFFFF" />
                    <Text style={styles.startWorkoutText}>Start This Workout</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.modalDoneButton}
                  onPress={() => setShowDayModal(false)}
                >
                  <Text style={styles.modalDoneText}>Done</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Save Plan Modal */}
      <Modal visible={showSaveModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.saveModalContent}>
            <Text style={styles.saveModalTitle}>Save Plan</Text>
            <TextInput
              style={styles.saveInput}
              value={planName}
              onChangeText={setPlanName}
              placeholder="Enter plan name"
              placeholderTextColor="#666"
            />
            <View style={styles.saveModalButtons}>
              <TouchableOpacity
                style={styles.saveCancelButton}
                onPress={() => setShowSaveModal(false)}
              >
                <Text style={styles.saveCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveConfirmButton} onPress={handleSavePlan}>
                <Text style={styles.saveConfirmText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Saved Plans Modal */}
      <Modal visible={showSavedPlansModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.savedPlansContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Saved Plans</Text>
              <TouchableOpacity onPress={() => setShowSavedPlansModal(false)}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {savedPlans.length === 0 ? (
              <View style={styles.emptyPlans}>
                <Ionicons name="folder-open-outline" size={48} color="#2D2D2D" />
                <Text style={styles.emptyPlansText}>No saved plans yet</Text>
              </View>
            ) : (
              <ScrollView style={styles.savedPlansList}>
                {savedPlans.map((plan) => (
                  <View key={plan.id} style={styles.savedPlanItem}>
                    <TouchableOpacity
                      style={styles.savedPlanInfo}
                      onPress={() => {
                        loadPlan(plan.id);
                        setShowSavedPlansModal(false);
                      }}
                    >
                      <Text style={styles.savedPlanName}>{plan.name}</Text>
                      <Text style={styles.savedPlanDate}>
                        {new Date(plan.createdAt).toLocaleDateString()}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{ padding: 10 }}
                      onPress={() => {
                        Alert.alert('Delete Plan', 'Are you sure you want to delete this plan?', [
                          { text: 'Cancel', style: 'cancel' },
                          { 
                            text: 'Delete', 
                            style: 'destructive', 
                            onPress: () => deletePlan(plan.id)
                          },
                        ]);
                      }}
                    >
                      <Ionicons name="trash-outline" size={22} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
      {/* Muscle Selector Modal */}
      <Modal visible={showMuscleSelectorModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select Muscles {activeMuscleSelectorDay !== null ? `for ${FULL_DAY_NAMES[activeMuscleSelectorDay]}` : ''}
              </Text>
              <TouchableOpacity onPress={() => setShowMuscleSelectorModal(false)}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {BODY_PARTS.map((bodyPart) => (
                <View key={bodyPart} style={styles.muscleGroupSection}>
                  <Text style={styles.bodyPartLabel}>{bodyPart}</Text>
                  <View style={styles.muscleChipsRow}>
                    {getMuscleGroupsByBodyPart(bodyPart).map((mg) => {
                      const isSelected = activeMuscleSelectorDay !== null && 
                        dayMuscleGroups[activeMuscleSelectorDay]?.includes(mg);
                      
                      return (
                        <TouchableOpacity
                          key={mg}
                          style={[
                            styles.muscleChip,
                            isSelected && styles.muscleChipSelected,
                          ]}
                          onPress={() => activeMuscleSelectorDay !== null && handleMuscleGroupToggle(activeMuscleSelectorDay, mg)}
                        >
                          <Text
                            style={[
                              styles.muscleChipText,
                              isSelected && styles.muscleChipTextSelected,
                            ]}
                          >
                            {MUSCLE_GROUP_DISPLAY[mg].name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={styles.modalDoneButton}
              onPress={() => setShowMuscleSelectorModal(false)}
            >
              <Text style={styles.modalDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  savedButton: {
    padding: 4,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  modeButtonActive: {
    backgroundColor: '#4ECDC4',
  },
  modeText: {
    color: '#666',
    fontWeight: '600',
  },
  modeTextActive: {
    color: '#121212',
  },
  settingsSection: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  settingGroup: {
    marginBottom: 16,
  },
  settingLabel: {
    color: '#95A5A6',
    fontSize: 13,
    marginBottom: 10,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2D2D2D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayChipSelected: {
    backgroundColor: '#4ECDC4',
  },
  dayChipText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
  },
  dayChipTextSelected: {
    color: '#121212',
  },
  typesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#2D2D2D',
    borderWidth: 1,
    borderColor: '#3D3D3D',
  },
  typeChipText: {
    color: '#CCCCCC',
    fontSize: 13,
  },
  typeChipTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  intensityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  intensityChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#2D2D2D',
    alignItems: 'center',
  },
  intensityChipSelected: {
    backgroundColor: '#4ECDC4',
  },
  intensityChipText: {
    color: '#CCCCCC',
    fontSize: 13,
  },
  intensityChipTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  durationRow: {
    flexDirection: 'row',
    gap: 8,
  },
  durationChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#2D2D2D',
    alignItems: 'center',
  },
  durationChipSelected: {
    backgroundColor: '#4ECDC4',
  },
  durationChipText: {
    color: '#CCCCCC',
    fontSize: 13,
  },
  durationChipTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  settingLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  clearText: {
    color: '#FF6B6B',
    fontSize: 12,
    fontWeight: '600',
  },
  settingHint: {
    color: '#666',
    fontSize: 11,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  dayTypeAssignments: {
    gap: 8,
  },
  dayTypeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    padding: 10,
    borderRadius: 10,
  },
  dayTypeLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
    width: 90,
  },
  dayTypeChips: {
    flexDirection: 'row',
    gap: 6,
    flex: 1,
    justifyContent: 'flex-end',
  },
  miniTypeChip: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#3D3D3D',
    minWidth: 42,
    alignItems: 'center',
  },
  miniTypeText: {
    color: '#CCCCCC',
    fontSize: 10,
    fontWeight: '600',
  },
  miniTypeTextSelected: {
    color: '#121212',
  },
  dayCustomizationCard: {
    backgroundColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3D3D3D',
  },
  dayCustomizationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dayCustomizationName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  customizedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A3A',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  customizedText: {
    color: '#4ECDC4',
    fontSize: 10,
    fontWeight: '600',
  },
  dayCustomizationRow: {
    marginBottom: 10,
  },
  dayCustomizationLabel: {
    color: '#95A5A6',
    fontSize: 11,
    marginBottom: 6,
    fontWeight: '500',
  },
  intensityChips: {
    flexDirection: 'row',
    gap: 6,
  },
  intensityChipSmall: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#3D3D3D',
    minWidth: 36,
    alignItems: 'center',
  },
  intensityChipSmallSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  intensityChipSmallText: {
    color: '#CCCCCC',
    fontSize: 11,
    fontWeight: '600',
  },
  intensityChipSmallTextSelected: {
    color: '#121212',
  },
  durationChips: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  durationChipSmall: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#3D3D3D',
    minWidth: 42,
    alignItems: 'center',
  },
  durationChipSmallSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  durationChipSmallText: {
    color: '#CCCCCC',
    fontSize: 11,
    fontWeight: '600',
  },
  durationChipSmallTextSelected: {
    color: '#121212',
  },
  muscleGroupsExpander: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  muscleGroupsExpanderText: {
    color: '#4ECDC4',
    fontSize: 12,
    fontWeight: '500',
  },
  summaryBanner: {
    backgroundColor: '#2D2D2D',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#3D3D3D',
  },
  summaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 12,
    flex: 1,
  },
  generateButton: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
  },
  generateButtonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  planTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  planActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    padding: 8,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
  },
  weekOverview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  dayCard: {
    width: (width - 48) / 4,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 2,
    position: 'relative',
  },
  todayCard: {
    borderWidth: 3,
    backgroundColor: '#2D2820',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  dayName: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
    marginBottom: 2,
  },
  dateText: {
    color: '#95A5A6',
    fontSize: 11,
    marginTop: 2,
  },
  todayBadge: {
    backgroundColor: '#FFE66D',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  todayText: {
    color: '#121212',
    fontSize: 10,
    fontWeight: 'bold',
  },
  restDayContent: {
    alignItems: 'center',
  },
  restText: {
    color: '#666',
    fontSize: 10,
    marginTop: 4,
  },
  workoutDayContent: {
    alignItems: 'center',
  },
  workoutTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 4,
  },
  workoutTypeText: {
    color: '#121212',
    fontSize: 10,
    fontWeight: 'bold',
  },
  comboTypeBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginRight: 8,
  },
  miniWorkoutTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  miniWorkoutTypeText: {
    color: '#121212',
    fontSize: 9,
    fontWeight: 'bold',
  },
  durationText: {
    color: '#CCCCCC',
    fontSize: 11,
  },
  muscleCount: {
    color: '#666',
    fontSize: 9,
    marginTop: 2,
  },
  completedBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  calendarBadge: {
    position: 'absolute',
    top: 4,
    right: 22,
    backgroundColor: 'rgba(255,230,109,0.15)',
    borderRadius: 4,
    padding: 2,
  },
  weeklySummary: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryStat: {
    alignItems: 'center',
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  summaryLabel: {
    color: '#666',
    fontSize: 11,
    marginTop: 4,
  },
  bottomSpacer: {
    height: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  restDayToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
  },
  restDayToggleText: {
    color: '#FFFFFF',
    marginLeft: 12,
    fontSize: 16,
  },
  modalScroll: {
    maxHeight: 400,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalSectionTitle: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  modalTypesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalTypeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#2D2D2D',
    borderWidth: 1,
    borderColor: '#3D3D3D',
  },
  modalTypeText: {
    color: '#CCCCCC',
    fontSize: 14,
  },
  modalTypeTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  modalDurationRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalDurationChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2D2D2D',
    alignItems: 'center',
  },
  modalDurationChipSelected: {
    backgroundColor: '#4ECDC4',
  },
  modalDurationText: {
    color: '#CCCCCC',
    fontSize: 14,
  },
  modalDurationTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  muscleGroupSection: {
    marginBottom: 12,
  },
  bodyPartLabel: {
    color: '#95A5A6',
    fontSize: 12,
    marginBottom: 8,
  },
  muscleChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  muscleChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#2D2D2D',
  },
  muscleChipSelected: {
    backgroundColor: '#4ECDC4',
  },
  muscleChipText: {
    color: '#CCCCCC',
    fontSize: 12,
  },
  muscleChipTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  viewExercisesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2D2D2D',
    padding: 14,
    borderRadius: 12,
  },
  viewExercisesText: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
  },
  modalDoneButton: {
    backgroundColor: '#4ECDC4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  modalDoneText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
  startWorkoutButton: {
    backgroundColor: '#FF6B6B',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8,
  },
  startWorkoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  saveModalContent: {
    backgroundColor: '#1E1E1E',
    margin: 20,
    borderRadius: 20,
    padding: 20,
  },
  saveModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  saveInput: {
    backgroundColor: '#2D2D2D',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
  },
  saveModalButtons: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  saveCancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#2D2D2D',
    alignItems: 'center',
  },
  saveCancelText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  saveConfirmButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#4ECDC4',
    alignItems: 'center',
  },
  saveConfirmText: {
    color: '#121212',
    fontWeight: 'bold',
  },
  savedPlansContent: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '60%',
  },
  emptyPlans: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyPlansText: {
    color: '#666',
    marginTop: 12,
  },
  savedPlansList: {
    marginTop: 16,
  },
  savedPlanItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  savedPlanInfo: {
    flex: 1,
  },
  savedPlanName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  savedPlanDate: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
  },
});
