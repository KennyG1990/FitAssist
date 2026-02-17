import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWorkoutStore } from '../src/store/workoutStore';
import { useProfileStore } from '../src/store/profileStore';
import { useThemeStore } from '../src/store/themeStore';
import ExerciseCard from '../src/components/ExerciseCard';
import { MUSCLE_GROUP_DISPLAY } from '../src/data/exerciseDatabase';

const WORKOUT_TYPE_COLORS: Record<string, string> = {
  hiit: '#FF6B6B',
  cardio: '#4ECDC4',
  power: '#FFE66D',
  strength: '#95E1D3',
  mobility: '#DDA0DD',
  interval: '#9B59B6',
};

export default function WorkoutPreview() {
  const {
    currentWorkout,
    selectedMuscleGroups,
    selectedWorkoutType,
    selectedIntensity,
    selectedDuration,
    generateWorkout,
    startWorkout,
    resetWorkout,
    exerciseOverrides,
    setExerciseOverride,
    updateWorkoutTiming,
  } = useWorkoutStore();

  const { 
    profile, 
    loadProfile, 
    getCaloriesBurned, 
    getNutritionalAdvice,
    isProfileComplete,
  } = useProfileStore();

  const { colors } = useThemeStore();
  const [exercisesExpanded, setExercisesExpanded] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  if (!currentWorkout) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.emptyContainer}>
          <Ionicons name="barbell-outline" size={64} color="#666" />
          <Text style={styles.emptyText}>No workout generated</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleStartWorkout = () => {
    startWorkout();
    router.push('/active-workout');
  };

  const handleRegenerate = () => {
    generateWorkout();
  };

  const workoutColor = WORKOUT_TYPE_COLORS[selectedWorkoutType] || '#4ECDC4';

  const totalExercises =
    currentWorkout.warmup.length +
    currentWorkout.main.length +
    currentWorkout.cooldown.length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backArrow}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Your Workout</Text>
          <TouchableOpacity onPress={handleRegenerate} style={styles.regenerateButton}>
            <Ionicons name="refresh" size={24} color="#4ECDC4" />
          </TouchableOpacity>
        </View>

        {/* Workout Info Card */}
        <View style={[styles.infoCard, { borderColor: workoutColor }]}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Ionicons name="flash" size={24} color={workoutColor} />
              <Text style={styles.infoLabel}>Type</Text>
              <Text style={[styles.infoValue, { color: workoutColor }]}>
                {selectedWorkoutType.toUpperCase()}
              </Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <Ionicons name="speedometer" size={24} color="#FFE66D" />
              <Text style={styles.infoLabel}>Intensity</Text>
              <Text style={styles.infoValue}>
                {selectedIntensity.charAt(0).toUpperCase() + selectedIntensity.slice(1)}
              </Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <Ionicons name="time" size={24} color="#95E1D3" />
              <Text style={styles.infoLabel}>Duration</Text>
              <Text style={styles.infoValue}>~{selectedDuration} min</Text>
            </View>
          </View>
        </View>

        {/* Target Muscles */}
        <View style={styles.targetSection}>
          <Text style={styles.targetTitle}>Target Muscles</Text>
          <View style={styles.muscleTagsContainer}>
            {selectedMuscleGroups.map((mg) => (
              <View key={mg} style={[styles.muscleTag, { borderColor: workoutColor }]}>
                <Text style={styles.muscleTagText}>
                  {MUSCLE_GROUP_DISPLAY[mg].name}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Timing Structure — Interactive Global Baseline */}
        <View style={[styles.timingSection, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionHeader, { color: colors.text }]}>Timing Structure</Text>
          <Text style={[styles.timingSubtitle, { color: colors.textMuted }]}>
            Global baseline — tap to adjust (timed exercises keep their own duration)
          </Text>

          {/* Work row */}
          <View style={[styles.timingRow, { borderBottomColor: colors.border }]}>
            <View style={styles.timingRowLeft}>
              <Ionicons name="play-circle" size={20} color="#4ECDC4" />
              <Text style={[styles.timingRowLabel, { color: colors.text }]}>Work</Text>
            </View>
            <View style={styles.timingRowStepper}>
              <TouchableOpacity
                onPress={() => updateWorkoutTiming({ workDuration: Math.max(10, currentWorkout.timing.workDuration - 5) })}
                style={[styles.stepperBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                activeOpacity={0.6}>
                <Text style={[styles.stepperBtnText, { color: colors.text }]}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.timingRowValue, { color: colors.accent }]}>{currentWorkout.timing.workDuration}s</Text>
              <TouchableOpacity
                onPress={() => updateWorkoutTiming({ workDuration: currentWorkout.timing.workDuration + 5 })}
                style={[styles.stepperBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                activeOpacity={0.6}>
                <Text style={[styles.stepperBtnText, { color: colors.text }]}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Rest row */}
          <View style={[styles.timingRow, { borderBottomColor: colors.border }]}>
            <View style={styles.timingRowLeft}>
              <Ionicons name="pause-circle" size={20} color="#FFE66D" />
              <Text style={[styles.timingRowLabel, { color: colors.text }]}>Rest</Text>
            </View>
            <View style={styles.timingRowStepper}>
              <TouchableOpacity
                onPress={() => updateWorkoutTiming({ restDuration: Math.max(5, currentWorkout.timing.restDuration - 5) })}
                style={[styles.stepperBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                activeOpacity={0.6}>
                <Text style={[styles.stepperBtnText, { color: colors.text }]}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.timingRowValue, { color: '#FFE66D' }]}>{currentWorkout.timing.restDuration}s</Text>
              <TouchableOpacity
                onPress={() => updateWorkoutTiming({ restDuration: currentWorkout.timing.restDuration + 5 })}
                style={[styles.stepperBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                activeOpacity={0.6}>
                <Text style={[styles.stepperBtnText, { color: colors.text }]}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Set Rest row */}
          <View style={[styles.timingRow, { borderBottomColor: colors.border }]}>
            <View style={styles.timingRowLeft}>
              <Ionicons name="repeat" size={20} color="#95E1D3" />
              <Text style={[styles.timingRowLabel, { color: colors.text }]}>Set Rest</Text>
            </View>
            <View style={styles.timingRowStepper}>
              <TouchableOpacity
                onPress={() => updateWorkoutTiming({ setRest: Math.max(10, currentWorkout.timing.setRest - 10) })}
                style={[styles.stepperBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                activeOpacity={0.6}>
                <Text style={[styles.stepperBtnText, { color: colors.text }]}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.timingRowValue, { color: '#95E1D3' }]}>{currentWorkout.timing.setRest}s</Text>
              <TouchableOpacity
                onPress={() => updateWorkoutTiming({ setRest: currentWorkout.timing.setRest + 10 })}
                style={[styles.stepperBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                activeOpacity={0.6}>
                <Text style={[styles.stepperBtnText, { color: colors.text }]}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Exercises accordion row */}
          <TouchableOpacity
            style={[styles.timingRow, { borderBottomWidth: 0 }]}
            onPress={() => setExercisesExpanded(!exercisesExpanded)}
            activeOpacity={0.7}>
            <View style={styles.timingRowLeft}>
              <Ionicons name="list" size={20} color="#DDA0DD" />
              <Text style={[styles.timingRowLabel, { color: colors.text }]}>Exercises</Text>
            </View>
            <View style={styles.timingRowStepper}>
              <Text style={[styles.timingRowValue, { color: '#DDA0DD' }]}>{totalExercises}</Text>
              <Ionicons name={exercisesExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.accent} />
            </View>
          </TouchableOpacity>

          {/* Exercises Accordion Panel */}
          {exercisesExpanded && (
            <View style={[styles.exercisesPanel, { borderTopColor: colors.border }]}>
              {[
                { label: 'Warm Up', exercises: currentWorkout.warmup, color: '#FF9F43' },
                { label: 'Main Workout', exercises: currentWorkout.main, color: workoutColor },
                { label: 'Cool Down', exercises: currentWorkout.cooldown, color: '#5DADE2' },
              ].map(({ label, exercises, color }) => (
                exercises.length > 0 && (
                  <View key={label} style={styles.exerciseGroup}>
                    <Text style={[styles.exerciseGroupLabel, { color }]}>{label}</Text>
                    {exercises.map((exercise, idx) => {
                      const override = exerciseOverrides[exercise.id] || { reps: '', weight: '', duration: exercise.duration || 0 };
                      const isBodyweight = !exercise.requiredEquipment || exercise.requiredEquipment === 'bodyweight';
                      const isTimeBased = !!exercise.duration && exercise.duration > 0;
                      const overrideDuration = override.duration || exercise.duration || 30;
                      return (
                        <View key={exercise.id} style={[styles.exerciseRow, { borderBottomColor: colors.border }]}>
                          <View style={styles.exerciseRowLeft}>
                            <Text style={[styles.exerciseRowNum, { color: colors.textMuted }]}>{idx + 1}</Text>
                            <Text style={[styles.exerciseRowName, { color: colors.text }]} numberOfLines={1}>{exercise.name}</Text>
                          </View>
                          <View style={styles.exerciseRowControls}>
                            {isTimeBased ? (
                              <View style={styles.exerciseRowStepper}>
                                <TouchableOpacity
                                  onPress={() => setExerciseOverride(exercise.id, override.reps, override.weight, Math.max(5, overrideDuration - 5))}
                                  style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}>
                                  <Text style={[styles.stepperBtnText, { color: colors.text }]}>−</Text>
                                </TouchableOpacity>
                                <Text style={[styles.miniDurText, { color: colors.text }]}>{overrideDuration}s</Text>
                                <TouchableOpacity
                                  onPress={() => setExerciseOverride(exercise.id, override.reps, override.weight, overrideDuration + 5)}
                                  style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}>
                                  <Text style={[styles.stepperBtnText, { color: colors.text }]}>+</Text>
                                </TouchableOpacity>
                              </View>
                            ) : (
                              <>
                                <TextInput
                                  style={[styles.miniInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                                  value={override.reps}
                                  onChangeText={(v) => setExerciseOverride(exercise.id, v, override.weight)}
                                  placeholder={exercise.reps || 'reps'}
                                  placeholderTextColor={colors.textMuted}
                                  keyboardType="default"
                                />
                                {!isBodyweight && (
                                  <>
                                    <Text style={[styles.miniSep, { color: colors.textMuted }]}>×</Text>
                                    <TextInput
                                      style={[styles.miniInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                                      value={override.weight}
                                      onChangeText={(v) => setExerciseOverride(exercise.id, override.reps, v)}
                                      placeholder="0kg"
                                      placeholderTextColor={colors.textMuted}
                                      keyboardType="decimal-pad"
                                    />
                                  </>
                                )}
                              </>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )
              ))}
            </View>
          )}
        </View>

        {/* Calorie Estimate - Only if profile is set */}
        {isProfileComplete && (
          <View style={styles.calorieCard}>
            <View style={styles.calorieHeader}>
              <Ionicons name="flame" size={24} color="#FF6B6B" />
              <Text style={styles.calorieTitle}>Estimated Calories</Text>
            </View>
            <View style={styles.calorieContent}>
              <Text style={styles.calorieValue}>
                ~{getCaloriesBurned(selectedWorkoutType, selectedDuration, selectedIntensity)}
              </Text>
              <Text style={styles.calorieUnit}>kcal</Text>
            </View>
            <Text style={styles.calorieNote}>
              Based on your profile ({profile.weight || 'N/A'}kg, {selectedDuration} min {selectedWorkoutType})
            </Text>
          </View>
        )}

        {/* Nutritional Advice */}
        <View style={styles.nutritionSection}>
          <View style={styles.nutritionHeader}>
            <Ionicons name="nutrition" size={20} color="#95E1D3" />
            <Text style={styles.nutritionTitle}>Nutrition Tips for {selectedWorkoutType.toUpperCase()}</Text>
          </View>
          
          {/* Calorie Burn Info */}
          <View style={styles.nutritionCalorieCard}>
            <Ionicons name="flame" size={18} color="#FF6B6B" />
            <Text style={styles.nutritionCalorieText}>
              This workout will burn approximately{' '}
              <Text style={styles.nutritionCalorieValue}>
                {getCaloriesBurned(selectedWorkoutType, selectedDuration, selectedIntensity)}
              </Text>
              {' '}calories
              {isProfileComplete && profile.weight 
                ? ' based on your profile' 
                : ' (estimated for average adult)'}
            </Text>
          </View>
          
          {getNutritionalAdvice(selectedWorkoutType).slice(0, 3).map((advice, idx) => (
            <View key={idx} style={styles.nutritionItem}>
              <View style={styles.nutritionBullet} />
              <Text style={styles.nutritionText}>{advice}</Text>
            </View>
          ))}
        </View>

        {/* Warmup Section */}
        <View style={styles.phaseSection}>
          <View style={styles.phaseHeader}>
            <View style={[styles.phaseBadge, { backgroundColor: '#FF9F43' }]}>
              <Ionicons name="flame" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.phaseTitle}>Warm Up</Text>
            <Text style={styles.phaseCount}>{currentWorkout.warmup.length} exercises</Text>
          </View>
          {currentWorkout.warmup.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              index={index}
              showDetails={false}
            />
          ))}
        </View>

        {/* Main Workout Section */}
        <View style={styles.phaseSection}>
          <View style={styles.phaseHeader}>
            <View style={[styles.phaseBadge, { backgroundColor: workoutColor }]}>
              <Ionicons name="barbell" size={18} color="#FFFFFF" />
            </View>
            <Text style={[styles.phaseTitle, { color: colors.text }]}>Main Workout</Text>
            <Text style={[styles.phaseCount, { color: colors.textMuted }]}>{currentWorkout.main.length} exercises</Text>
          </View>
          {currentWorkout.main.map((exercise, index) => {
            const override = exerciseOverrides[exercise.id] || { reps: '', weight: '' };
            const isBodyweight = !exercise.requiredEquipment || exercise.requiredEquipment === 'bodyweight';
            return (
              <View key={exercise.id}>
                <ExerciseCard exercise={exercise} index={index} showDetails={true} />
                {/* Reps / Weight override row */}
                <View style={[styles.overrideRow, { backgroundColor: colors.surfaceLight }]}>
                  <Ionicons name="options-outline" size={14} color={colors.textMuted} style={{ marginRight: 6 }} />
                  <Text style={[styles.overrideLabel, { color: colors.textMuted }]}>Set target:</Text>
                  <View style={styles.overrideField}>
                    <TextInput
                      style={[styles.overrideInput, { color: colors.text, borderColor: colors.border }]}
                      value={override.reps}
                      onChangeText={(v) => setExerciseOverride(exercise.id, v, override.weight)}
                      placeholder={exercise.reps || 'reps'}
                      placeholderTextColor={colors.textMuted}
                      keyboardType="default"
                    />
                    <Text style={[styles.overrideUnit, { color: colors.textMuted }]}>reps</Text>
                  </View>
                  {!isBodyweight && (
                    <View style={styles.overrideField}>
                      <TextInput
                        style={[styles.overrideInput, { color: colors.text, borderColor: colors.border }]}
                        value={override.weight}
                        onChangeText={(v) => setExerciseOverride(exercise.id, override.reps, v)}
                        placeholder="0"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                      />
                      <Text style={[styles.overrideUnit, { color: colors.textMuted }]}>kg</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* Cooldown Section */}
        <View style={styles.phaseSection}>
          <View style={styles.phaseHeader}>
            <View style={[styles.phaseBadge, { backgroundColor: '#5DADE2' }]}>
              <Ionicons name="snow" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.phaseTitle}>Cool Down</Text>
            <Text style={styles.phaseCount}>{currentWorkout.cooldown.length} exercises</Text>
          </View>
          {currentWorkout.cooldown.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              index={index}
              showDetails={false}
            />
          ))}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Fixed Start Button */}
      <View style={styles.startButtonContainer}>
        <TouchableOpacity style={styles.startButton} onPress={handleStartWorkout}>
          <Ionicons name="play" size={28} color="#121212" />
          <Text style={styles.startButtonText}>Start Workout</Text>
        </TouchableOpacity>
      </View>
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
  backArrow: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  regenerateButton: {
    padding: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#666',
    fontSize: 18,
    marginTop: 16,
  },
  backButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#4ECDC4',
    borderRadius: 8,
  },
  backButtonText: {
    color: '#121212',
    fontWeight: 'bold',
  },
  infoCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  infoItem: {
    alignItems: 'center',
    flex: 1,
  },
  infoDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#2D2D2D',
  },
  infoLabel: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
  },
  infoValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  targetSection: {
    marginBottom: 16,
  },
  targetTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  muscleTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  muscleTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#1E1E1E',
  },
  muscleTagText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  timingSection: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  timingSubtitle: {
    fontSize: 11,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  timingRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  timingRowLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  timingRowStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timingRowValue: {
    fontSize: 18,
    fontWeight: '800',
    minWidth: 52,
    textAlign: 'center',
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 24,
  },
  // Legacy columns kept for any remaining references
  timingGrid: { flexDirection: 'row' },
  timingBlock: { alignItems: 'center', flex: 1 },
  timingLabel: { fontSize: 11 },
  timingStepper: { flexDirection: 'row' },
  stepperValue: { fontSize: 13, fontWeight: '700' },
  exercisesPanel: {
    marginTop: 12,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  exerciseGroup: {
    marginBottom: 10,
  },
  exerciseGroupLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  exerciseRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  exerciseRowNum: {
    fontSize: 12,
    fontWeight: '600',
    width: 16,
  },
  exerciseRowName: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  exerciseRowControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniInput: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '600',
    width: 60,
    textAlign: 'center',
  },
  miniSep: {
    fontSize: 12,
    fontWeight: '600',
  },
  miniDurText: {
    fontSize: 13,
    fontWeight: '700',
    minWidth: 34,
    textAlign: 'center',
  },
  exerciseRowStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calorieCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FF6B6B',
  },
  calorieHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  calorieTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  calorieContent: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  calorieValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  calorieUnit: {
    fontSize: 16,
    color: '#666',
    marginLeft: 8,
  },
  calorieNote: {
    color: '#666',
    fontSize: 12,
    marginTop: 8,
  },
  nutritionSection: {
    backgroundColor: '#1A2A2A',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2D4D4D',
  },
  nutritionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  nutritionTitle: {
    color: '#95E1D3',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  nutritionCalorieCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2020',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3D2D2D',
  },
  nutritionCalorieText: {
    color: '#CCCCCC',
    fontSize: 13,
    marginLeft: 10,
    flex: 1,
    lineHeight: 18,
  },
  nutritionCalorieValue: {
    color: '#FF6B6B',
    fontWeight: '700',
    fontSize: 14,
  },
  nutritionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  nutritionBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#95E1D3',
    marginRight: 10,
    marginTop: 6,
  },
  nutritionText: {
    color: '#CCCCCC',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  phaseSection: {
    marginBottom: 24,
  },
  phaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  phaseBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  phaseTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
    flex: 1,
  },
  phaseCount: {
    color: '#666',
    fontSize: 13,
  },
  bottomSpacer: {
    height: 100,
  },
  overrideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: -4,
    marginBottom: 12,
    gap: 6,
  },
  overrideLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginRight: 4,
  },
  overrideField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  overrideInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    minWidth: 50,
  },
  overrideUnit: {
    fontSize: 12,
    fontWeight: '600',
  },
  startButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#121212',
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  startButton: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
  },
  startButtonText: {
    color: '#121212',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
});
