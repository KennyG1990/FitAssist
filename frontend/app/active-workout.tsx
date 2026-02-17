import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  Dimensions,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWorkoutStore } from '../src/store/workoutStore';
import { useProfileStore } from '../src/store/profileStore';
import { useThemeStore } from '../src/store/themeStore';
import { useAuth } from '../src/context/AuthContext';
import Timer from '../src/components/Timer';
import { MUSCLE_GROUP_DISPLAY, Exercise } from '../src/data/exerciseDatabase';

const { width } = Dimensions.get('window');

const PHASE_COLORS = {
  warmup: '#FF9F43',
  main: '#4ECDC4',
  cooldown: '#5DADE2',
};

const PHASE_LABELS = {
  warmup: 'Warm Up',
  main: 'Main Workout',
  cooldown: 'Cool Down',
};

export default function ActiveWorkout() {
  const {
    currentWorkout,
    currentPhase,
    currentExerciseIndex,
    timeRemaining,
    isResting,
    isWorkoutActive,
    setTimeRemaining,
    nextExercise,
    completeWorkout,
    resetWorkout,
  } = useWorkoutStore();

  const { profile, loadProfile, getMotivationalPrompt } = useProfileStore();
  const { colors } = useThemeStore();
  const { getToken } = useAuth();

  const [isPaused, setIsPaused] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [motivationalMessage, setMotivationalMessage] = useState('');
  const [lastMessageTime, setLastMessageTime] = useState(0);
  const [overloadSuggestion, setOverloadSuggestion] = useState<any>(null);
  const [showLogSet, setShowLogSet] = useState(false);
  const [logWeight, setLogWeight] = useState('');
  const [logReps, setLogReps] = useState('');

  // Load profile
  useEffect(() => {
    loadProfile();
  }, []);

  // Redirect if no active workout
  useEffect(() => {
    if (!currentWorkout || !isWorkoutActive) {
      router.replace('/');
    }
  }, [currentWorkout, isWorkoutActive]);

  // Fetch progressive overload suggestion for current exercise
  useEffect(() => {
    if (!currentWorkout || !isWorkoutActive || isResting) return;
    const exercises = currentWorkout[currentPhase];
    const exercise = exercises[currentExerciseIndex];
    if (!exercise || currentPhase !== 'main') { setOverloadSuggestion(null); return; }
    const fetchSuggestion = async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const res = await fetch(
          `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/overload/suggest?exercise_name=${encodeURIComponent(exercise.name)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (res.ok) setOverloadSuggestion(await res.json());
        else setOverloadSuggestion(null);
      } catch { setOverloadSuggestion(null); }
    };
    fetchSuggestion();
  }, [currentPhase, currentExerciseIndex, isResting, currentWorkout, isWorkoutActive]);

  const handleLogSet = async () => {
    if (!logWeight || !logReps || !currentWorkout) return;
    const exercises = currentWorkout[currentPhase];
    const exercise = exercises[currentExerciseIndex];
    const token = await getToken();
    if (!token || !exercise) return;
    try {
      await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/overload/log`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ exercise_name: exercise.name, set_number: 1, weight: parseFloat(logWeight), reps: parseInt(logReps), unit: 'kg' }),
      });
      setShowLogSet(false); setLogWeight(''); setLogReps('');
      Alert.alert('Logged!', `${logWeight}kg x ${logReps} saved`);
    } catch {}
  };

  // Update motivational message based on workout state
  useEffect(() => {
    if (!currentWorkout || !isWorkoutActive) return;
    
    const now = Date.now();
    // Only update message every 5 seconds to avoid too frequent changes
    if (now - lastMessageTime < 5000 && motivationalMessage) return;

    const exercises = currentWorkout[currentPhase];
    const warmupTotal = currentWorkout.warmup.length;
    const mainTotal = currentWorkout.main.length;
    const cooldownTotal = currentWorkout.cooldown.length;
    const totalExercises = warmupTotal + mainTotal + cooldownTotal;

    let completedExercises = 0;
    if (currentPhase === 'warmup') {
      completedExercises = currentExerciseIndex;
    } else if (currentPhase === 'main') {
      completedExercises = warmupTotal + currentExerciseIndex;
    } else {
      completedExercises = warmupTotal + mainTotal + currentExerciseIndex;
    }
    const progress = completedExercises / totalExercises;

    let context: 'exercise' | 'rest' | 'halfway' | 'almostDone' | 'complete';
    
    if (isResting) {
      context = 'rest';
    } else if (progress >= 0.85) {
      context = 'almostDone';
    } else if (progress >= 0.45 && progress <= 0.55) {
      context = 'halfway';
    } else {
      context = 'exercise';
    }

    const message = getMotivationalPrompt(context);
    setMotivationalMessage(message);
    setLastMessageTime(now);
  }, [currentPhase, currentExerciseIndex, isResting, currentWorkout, isWorkoutActive]);

  if (!currentWorkout || !isWorkoutActive) {
    return null;
  }

  const exercises = currentWorkout[currentPhase];
  const currentExercise = exercises[currentExerciseIndex];
  const totalExercisesInPhase = exercises.length;
  const phaseColor = PHASE_COLORS[currentPhase];

  // Calculate overall progress
  const warmupTotal = currentWorkout.warmup.length;
  const mainTotal = currentWorkout.main.length;
  const cooldownTotal = currentWorkout.cooldown.length;
  const totalExercises = warmupTotal + mainTotal + cooldownTotal;

  let completedExercises = 0;
  if (currentPhase === 'warmup') {
    completedExercises = currentExerciseIndex;
  } else if (currentPhase === 'main') {
    completedExercises = warmupTotal + currentExerciseIndex;
  } else {
    completedExercises = warmupTotal + mainTotal + currentExerciseIndex;
  }
  const overallProgress = completedExercises / totalExercises;

  const handleExitWorkout = () => {
    Alert.alert(
      'Exit Workout?',
      'Your progress will not be saved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Exit',
          style: 'destructive',
          onPress: () => {
            resetWorkout();
            router.replace('/');
          },
        },
      ]
    );
  };

  const handleSkipExercise = () => {
    setMotivationalMessage(''); // Reset to get new message
    setLastMessageTime(0);
    nextExercise();
  };

  const handleTimerComplete = () => {
    setMotivationalMessage(''); // Reset to get new message
    setLastMessageTime(0);
    // Check if this was the last exercise in cooldown
    if (
      currentPhase === 'cooldown' &&
      currentExerciseIndex === exercises.length - 1 &&
      !isResting
    ) {
      // Workout complete!
      completeWorkout();
      router.replace('/workout-complete');
    } else {
      nextExercise();
    }
  };

  const getExerciseIcon = (exercise: Exercise): keyof typeof Ionicons.glyphMap => {
    if (exercise.name.toLowerCase().includes('plank')) return 'body-outline';
    if (exercise.name.toLowerCase().includes('squat')) return 'fitness-outline';
    if (exercise.name.toLowerCase().includes('lunge')) return 'walk-outline';
    if (exercise.name.toLowerCase().includes('jump')) return 'arrow-up-outline';
    if (exercise.name.toLowerCase().includes('push')) return 'hand-left-outline';
    if (exercise.name.toLowerCase().includes('stretch')) return 'expand-outline';
    return 'fitness-outline';
  };

  // Get next exercise preview
  const getNextExercise = (): Exercise | null => {
    if (currentExerciseIndex < exercises.length - 1) {
      return exercises[currentExerciseIndex + 1];
    }
    // Next phase
    if (currentPhase === 'warmup' && currentWorkout.main.length > 0) {
      return currentWorkout.main[0];
    }
    if (currentPhase === 'main' && currentWorkout.cooldown.length > 0) {
      return currentWorkout.cooldown[0];
    }
    return null;
  };

  const nextExercisePreview = getNextExercise();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleExitWorkout} style={styles.exitButton}>
          <Ionicons name="close" size={24} color="#FF6B6B" />
        </TouchableOpacity>
        <View style={styles.phaseIndicator}>
          <View style={[styles.phaseDot, { backgroundColor: phaseColor }]} />
          <Text style={[styles.phaseText, { color: phaseColor }]}>
            {PHASE_LABELS[currentPhase]}
          </Text>
        </View>
        <TouchableOpacity onPress={handleSkipExercise} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
          <Ionicons name="play-forward" size={18} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${overallProgress * 100}%`, backgroundColor: phaseColor },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {completedExercises + 1} / {totalExercises}
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Exercise Info */}
        {!isResting && (
          <View style={styles.exerciseContainer}>
            <View style={[styles.exerciseIconContainer, { borderColor: phaseColor }]}>
              <Ionicons
                name={getExerciseIcon(currentExercise)}
                size={48}
                color={phaseColor}
              />
            </View>

            <Text style={styles.exerciseName}>{currentExercise.name}</Text>

            <View style={styles.muscleTagsContainer}>
              {currentExercise.muscleGroups.slice(0, 3).map((mg) => (
                <View key={mg} style={[styles.muscleTag, { borderColor: phaseColor }]}>
                  <Text style={styles.muscleTagText}>
                    {MUSCLE_GROUP_DISPLAY[mg].name}
                  </Text>
                </View>
              ))}
            </View>

            {/* Duration/Reps indicator */}
            <View style={styles.repIndicator}>
              <Ionicons name="repeat-outline" size={20} color="#FFE66D" />
              <Text style={styles.repText}>
                {currentExercise.duration
                  ? `${currentExercise.duration} seconds`
                  : currentExercise.reps}
              </Text>
            </View>

            {/* Progressive Overload Suggestion */}
            {overloadSuggestion?.suggestion && (
              <View style={[styles.overloadCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.overloadHeader}>
                  <Ionicons name="trending-up" size={16} color="#4ECDC4" />
                  <Text style={[styles.overloadTitle, { color: '#4ECDC4' }]}>Progressive Overload</Text>
                </View>
                <Text style={[styles.overloadMsg, { color: colors.text }]}>{overloadSuggestion.message}</Text>
                <Text style={[styles.overloadTarget, { color: colors.textMuted }]}>
                  Target: {overloadSuggestion.suggestion.weight}{overloadSuggestion.suggestion.unit} x {overloadSuggestion.suggestion.reps}
                </Text>
              </View>
            )}

            {/* Log Set Button */}
            {currentPhase === 'main' && !showLogSet && (
              <TouchableOpacity
                style={[styles.logSetBtn, { backgroundColor: colors.surface, borderColor: '#4ECDC4' }]}
                onPress={() => { setShowLogSet(true); if (overloadSuggestion?.suggestion) { setLogWeight(String(overloadSuggestion.suggestion.weight)); setLogReps(String(overloadSuggestion.suggestion.reps)); } }}
                data-testid="log-set-btn"
              >
                <Ionicons name="create-outline" size={18} color="#4ECDC4" />
                <Text style={{ color: '#4ECDC4', fontWeight: '600', fontSize: 14 }}>Log Set</Text>
              </TouchableOpacity>
            )}

            {/* Quick Log Set Input */}
            {showLogSet && (
              <View style={[styles.logSetPanel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.logInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                    value={logWeight}
                    onChangeText={setLogWeight}
                    placeholder="kg"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                  />
                  <Text style={{ color: colors.textMuted, alignSelf: 'center' }}>x</Text>
                  <TextInput
                    style={[styles.logInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                    value={logReps}
                    onChangeText={setLogReps}
                    placeholder="reps"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                  />
                  <TouchableOpacity style={styles.logSaveBtn} onPress={handleLogSet} data-testid="log-save-btn">
                    <Ionicons name="checkmark" size={20} color="#121212" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setShowLogSet(false); setLogWeight(''); setLogReps(''); }}>
                    <Ionicons name="close" size={22} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Rest indicator */}
        {isResting && (
          <View style={styles.restContainer}>
            <Ionicons name="pause-circle-outline" size={64} color="#FFE66D" />
            <Text style={styles.restTitle}>Rest</Text>
            <Text style={styles.restSubtitle}>Catch your breath!</Text>
          </View>
        )}

        {/* Timer */}
        <Timer
          duration={
            isResting
              ? currentWorkout.timing.restDuration
              : currentExercise.duration || currentWorkout.timing.workDuration
          }
          timeRemaining={timeRemaining}
          isResting={isResting}
          isPaused={isPaused}
          onTimeUpdate={setTimeRemaining}
          onComplete={handleTimerComplete}
          onPauseToggle={() => setIsPaused(!isPaused)}
        />

        {/* Motivational Message */}
        {motivationalMessage && (
          <View style={[styles.motivationalBanner, isResting && styles.motivationalBannerRest]}>
            <Ionicons 
              name={isResting ? 'star' : 'flame'} 
              size={20} 
              color={isResting ? '#FFE66D' : '#4ECDC4'} 
            />
            <Text style={[styles.motivationalText, isResting && styles.motivationalTextRest]}>
              {motivationalMessage}
            </Text>
          </View>
        )}

        {/* Instructions */}
        {!isResting && showInstructions && (
          <View style={styles.instructionsContainer}>
            <TouchableOpacity
              style={styles.instructionsHeader}
              onPress={() => setShowInstructions(!showInstructions)}
            >
              <Text style={styles.instructionsTitle}>Instructions</Text>
              <Ionicons
                name={showInstructions ? 'chevron-up' : 'chevron-down'}
                size={20}
                color="#4ECDC4"
              />
            </TouchableOpacity>
            {currentExercise.instructions.map((instruction, idx) => (
              <View key={idx} style={styles.instructionItem}>
                <View style={[styles.instructionNumber, { backgroundColor: phaseColor }]}>
                  <Text style={styles.instructionNumberText}>{idx + 1}</Text>
                </View>
                <Text style={styles.instructionText}>{instruction}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Next Exercise Preview */}
        {nextExercisePreview && (
          <View style={styles.nextPreview}>
            <Text style={styles.nextLabel}>Up Next</Text>
            <View style={styles.nextExercise}>
              <Ionicons
                name={getExerciseIcon(nextExercisePreview)}
                size={24}
                color="#666"
              />
              <Text style={styles.nextExerciseName}>{nextExercisePreview.name}</Text>
            </View>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  exitButton: {
    padding: 8,
  },
  phaseIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  phaseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  phaseText: {
    fontSize: 16,
    fontWeight: '600',
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  skipText: {
    color: '#666',
    marginRight: 4,
    fontSize: 14,
  },
  progressContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#2D2D2D',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    color: '#666',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  exerciseContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  exerciseIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    marginBottom: 16,
  },
  exerciseName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  muscleTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  muscleTag: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: '#1E1E1E',
  },
  muscleTagText: {
    color: '#CCCCCC',
    fontSize: 12,
  },
  repIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  repText: {
    color: '#FFE66D',
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  restContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  restTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFE66D',
    marginTop: 16,
  },
  restSubtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
  motivationalBanner: {
    backgroundColor: '#1A2A2A',
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  motivationalBannerRest: {
    backgroundColor: '#2A2A1A',
    borderColor: '#FFE66D',
  },
  motivationalText: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 10,
    flex: 1,
    lineHeight: 20,
  },
  motivationalTextRest: {
    color: '#FFE66D',
  },
  instructionsContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  instructionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  instructionNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionNumberText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  instructionText: {
    color: '#CCCCCC',
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  nextPreview: {
    marginTop: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  nextLabel: {
    color: '#666',
    fontSize: 12,
    marginBottom: 8,
  },
  nextExercise: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nextExerciseName: {
    color: '#999',
    fontSize: 16,
    marginLeft: 12,
  },
  bottomSpacer: {
    height: 40,
  },
});
