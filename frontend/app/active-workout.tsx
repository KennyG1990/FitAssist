import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
    addWeightVolume,
    exerciseOverrides,
  } = useWorkoutStore();

  const { profile, loadProfile, getMotivationalPrompt } = useProfileStore();
  const { colors } = useThemeStore();
  const { getToken } = useAuth();
  const insets = useSafeAreaInsets();

  const [isPaused, setIsPaused] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [motivationalMessage, setMotivationalMessage] = useState('');
  const [lastMessageTime, setLastMessageTime] = useState(0);
  const [overloadSuggestion, setOverloadSuggestion] = useState<any>(null);
  const [showLogSet, setShowLogSet] = useState(false);
  const [logWeight, setLogWeight] = useState('');
  const [logReps, setLogReps] = useState('');
  const [spotifyConnected, setSpotifyConnected] = useState(false);

  // User-customizable per-exercise overrides
  const [customReps, setCustomReps] = useState('');
  const [customWeight, setCustomWeight] = useState('');
  const [customWorkDuration, setCustomWorkDuration] = useState(0);
  const [customRestDuration, setCustomRestDuration] = useState(0);

  const API = process.env.EXPO_PUBLIC_BACKEND_URL;

  // Load profile + check Spotify connection
  useEffect(() => {
    loadProfile();
    // Check if Spotify is connected (silently, for pause/resume feature)
    const checkSpotify = async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const res = await fetch(`${API}/api/spotify/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setSpotifyConnected(data.connected === true);
        }
      } catch {}
    };
    checkSpotify();
  }, []);

  // Pause / Resume Spotify when workout is paused/resumed
  useEffect(() => {
    if (!spotifyConnected) return;
    const controlSpotify = async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const action = isPaused ? 'pause' : 'play';
        await fetch(`${API}/api/spotify/${action}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {} // Silent — don't interrupt the workout
    };
    controlSpotify();
  }, [isPaused, spotifyConnected]);

  // Reset custom values when exercise changes — use preview overrides as defaults
  useEffect(() => {
    if (!currentWorkout || !isWorkoutActive) return;
    const exercises = currentWorkout[currentPhase];
    const exercise = exercises[currentExerciseIndex];
    if (exercise) {
      const override = exerciseOverrides[exercise.id];
      setCustomReps(override?.reps || exercise.reps || '');
      setCustomWeight(override?.weight || '');
      // For timed exercises, prefer override duration, then exercise duration, then workout timing
      const baseDuration = exercise.duration && exercise.duration > 0
        ? (override?.duration ?? exercise.duration)
        : currentWorkout.timing.workDuration;
      setCustomWorkDuration(baseDuration);
      setCustomRestDuration(currentWorkout.timing.restDuration);
    }
  }, [currentPhase, currentExerciseIndex, currentWorkout, isWorkoutActive, exerciseOverrides]);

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
    // Record weight volume for main-phase exercises that have weight set
    if (currentPhase === 'main' && !isResting) {
      const w = parseFloat(customWeight);
      const r = parseInt(customReps, 10);
      if (!isNaN(w) && w > 0 && !isNaN(r) && r > 0) {
        addWeightVolume(w, r);
      }
    }
    setMotivationalMessage(''); // Reset to get new message
    setLastMessageTime(0);
    nextExercise();
  };

  const handleTimerComplete = () => {
    // Record weight volume for main-phase exercise when work interval ends
    if (currentPhase === 'main' && !isResting) {
      const w = parseFloat(customWeight);
      const r = parseInt(customReps, 10);
      if (!isNaN(w) && w > 0 && !isNaN(r) && r > 0) {
        addWeightVolume(w, r);
      }
    }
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

  // Bodyweight = no requiredEquipment, or explicitly bodyweight — hide weight column for these
  const isBodyweightExercise = (exercise: Exercise) =>
    !exercise.requiredEquipment || exercise.requiredEquipment === 'bodyweight';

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
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleExitWorkout} style={styles.exitButton} testID="exit-workout-btn">
          <Ionicons name="close" size={24} color={colors.danger} />
        </TouchableOpacity>
        <View style={styles.phaseIndicator}>
          <View style={[styles.phaseDot, { backgroundColor: phaseColor }]} />
          <Text style={[styles.phaseText, { color: phaseColor }]}>
            {PHASE_LABELS[currentPhase]}
          </Text>
        </View>
        <TouchableOpacity onPress={handleSkipExercise} style={styles.skipButton} testID="skip-exercise-btn">
          <Text style={[styles.skipText, { color: colors.textMuted }]}>Skip</Text>
          <Ionicons name="play-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { backgroundColor: colors.surfaceLight }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${overallProgress * 100}%`, backgroundColor: phaseColor },
            ]}
          />
        </View>
        <Text style={[styles.progressText, { color: colors.textMuted }]}>
          {completedExercises + 1} / {totalExercises}
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Exercise Info */}
        {!isResting && (
          <View style={styles.exerciseContainer}>
            <View style={[styles.exerciseIconContainer, { borderColor: phaseColor, backgroundColor: colors.surface }]}>
              <Ionicons
                name={getExerciseIcon(currentExercise)}
                size={48}
                color={phaseColor}
              />
            </View>

            <Text style={[styles.exerciseName, { color: colors.text }]}>{currentExercise.name}</Text>

            <View style={styles.muscleTagsContainer}>
              {currentExercise.muscleGroups.slice(0, 3).map((mg) => (
                <View key={mg} style={[styles.muscleTag, { borderColor: phaseColor, backgroundColor: colors.surface }]}>
                  <Text style={[styles.muscleTagText, { color: colors.textSecondary }]}>
                    {MUSCLE_GROUP_DISPLAY[mg].name}
                  </Text>
                </View>
              ))}
            </View>

            {/* Editable Reps / Weight / Work Duration */}
            <View style={[styles.adjustRow, { backgroundColor: colors.surfaceLight }]}>
              {/* For time-based exercises: show "Timed" badge instead of reps */}
              {currentExercise.duration && currentExercise.duration > 0 ? (
                <View style={[styles.adjustItem, { opacity: 0.6 }]}>
                  <Text style={[styles.adjustLabel, { color: colors.textMuted }]}>Type</Text>
                  <View style={[styles.adjustInput, { borderColor: colors.border, justifyContent: 'center', alignItems: 'center' }]}>
                    <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '700' }}>Timed</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.adjustItem}>
                  <Text style={[styles.adjustLabel, { color: colors.textMuted }]}>Reps</Text>
                  <TextInput
                    style={[styles.adjustInput, { color: colors.text, borderColor: colors.border }]}
                    value={customReps}
                    onChangeText={setCustomReps}
                    placeholder="-"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="default"
                    editable={true}
                  />
                </View>
              )}
              {/* Only show weight for non-bodyweight exercises */}
              {!isBodyweightExercise(currentExercise) && (
                <View style={styles.adjustItem}>
                  <Text style={[styles.adjustLabel, { color: colors.textMuted }]}>Weight</Text>
                  <View style={styles.adjustInputRow}>
                    <TextInput
                      style={[styles.adjustInput, { color: colors.text, borderColor: colors.border }]}
                      value={customWeight}
                      onChangeText={setCustomWeight}
                      placeholder="0"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                      editable={true}
                    />
                    <Text style={[styles.adjustUnit, { color: colors.textMuted }]}>kg</Text>
                  </View>
                </View>
              )}
              <View style={styles.adjustItem}>
                <Text style={[styles.adjustLabel, { color: colors.textMuted }]}>Work</Text>
                <View style={styles.adjustStepper}>
                  <TouchableOpacity
                    onPress={() => {
                      const newDur = Math.max(10, customWorkDuration - 5);
                      const delta = newDur - customWorkDuration;
                      setCustomWorkDuration(newDur);
                      setTimeRemaining(Math.max(1, timeRemaining + delta));
                    }}
                    style={[styles.stepBtn, { borderColor: colors.border }]}>
                    <Ionicons name="remove" size={16} color={colors.text} />
                  </TouchableOpacity>
                  <Text style={[styles.adjustValue, { color: colors.text }]}>{customWorkDuration}s</Text>
                  <TouchableOpacity
                    onPress={() => {
                      const newDur = customWorkDuration + 5;
                      setCustomWorkDuration(newDur);
                      setTimeRemaining(timeRemaining + 5);
                    }}
                    style={[styles.stepBtn, { borderColor: colors.border }]}>
                    <Ionicons name="add" size={16} color={colors.text} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Progressive Overload Suggestion */}
            {overloadSuggestion?.suggestion && (
              <View style={[styles.overloadCard, { backgroundColor: colors.surface, borderColor: colors.border }]} data-testid="overload-suggestion">
                <View style={styles.overloadHeader}>
                  <Ionicons name="trending-up" size={16} color={colors.accent} />
                  <Text style={[styles.overloadTitle, { color: colors.accent }]}>Progressive Overload</Text>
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
                style={[styles.logSetBtn, { backgroundColor: colors.surface, borderColor: colors.accent }]}
                onPress={() => {
                  setShowLogSet(true);
                  setIsPaused(true); // Auto-pause so user can type comfortably
                  if (overloadSuggestion?.suggestion) {
                    setLogWeight(String(overloadSuggestion.suggestion.weight));
                    setLogReps(String(overloadSuggestion.suggestion.reps));
                  } else {
                    setLogWeight(customWeight || '');
                    setLogReps(customReps || '');
                  }
                }}
                data-testid="log-set-btn"
              >
                <Ionicons name="create-outline" size={18} color={colors.accent} />
                <Text style={{ color: colors.accent, fontWeight: '600', fontSize: 14 }}>Log Set</Text>
              </TouchableOpacity>
            )}

            {/* Quick Log Set Input */}
            {showLogSet && (
              <View style={[styles.logSetPanel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.adjustLabel, { color: colors.textMuted, marginBottom: 8 }]}>Log this set:</Text>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  {!isBodyweightExercise(currentExercise) && (
                    <>
                      <TextInput
                        style={[styles.logInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                        value={logWeight}
                        onChangeText={setLogWeight}
                        placeholder="kg"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                        editable={true}
                        autoFocus={true}
                        returnKeyType="next"
                      />
                      <Text style={{ color: colors.textMuted, alignSelf: 'center', fontSize: 14 }}>kg ×</Text>
                    </>
                  )}
                  <TextInput
                    style={[styles.logInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border, flex: 1 }]}
                    value={logReps}
                    onChangeText={setLogReps}
                    placeholder="reps"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    editable={true}
                    autoFocus={isBodyweightExercise(currentExercise)}
                    returnKeyType="done"
                  />
                  <TouchableOpacity style={[styles.logSaveBtn, { backgroundColor: colors.accent }]} onPress={handleLogSet} data-testid="log-save-btn">
                    <Ionicons name="checkmark" size={20} color="#121212" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setShowLogSet(false); setLogWeight(''); setLogReps(''); setIsPaused(false); }}>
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
            <Ionicons name="pause-circle-outline" size={64} color={colors.warning} />
            <Text style={[styles.restTitle, { color: colors.warning }]}>Rest</Text>
            <Text style={[styles.restSubtitle, { color: colors.textMuted }]}>Catch your breath!</Text>
            <View style={[styles.restTimerAdjust, { backgroundColor: colors.surfaceLight }]}>
              <Text style={[styles.adjustLabel, { color: colors.textMuted }]}>Rest Duration</Text>
              <View style={styles.adjustStepper}>
                <TouchableOpacity onPress={() => setCustomRestDuration(Math.max(5, customRestDuration - 5))} style={[styles.stepBtn, { borderColor: colors.border }]}>
                  <Ionicons name="remove" size={16} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.adjustValue, { color: colors.text }]}>{customRestDuration}s</Text>
                <TouchableOpacity onPress={() => setCustomRestDuration(customRestDuration + 5)} style={[styles.stepBtn, { borderColor: colors.border }]}>
                  <Ionicons name="add" size={16} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Timer */}
        <Timer
          duration={isResting ? customRestDuration : customWorkDuration}
          timeRemaining={timeRemaining}
          isResting={isResting}
          isPaused={isPaused}
          onTimeUpdate={setTimeRemaining}
          onComplete={handleTimerComplete}
          onPauseToggle={() => setIsPaused(!isPaused)}
        />
        {/* Spotify pause indicator */}
        {spotifyConnected && isPaused && (
          <View style={styles.spotifyPausedBadge}>
            <Ionicons name="musical-notes" size={12} color="#1DB954" />
            <Text style={styles.spotifyPausedText}>Spotify paused</Text>
          </View>
        )}

        {/* Motivational Message */}
        {motivationalMessage && (
          <View style={[styles.motivationalBanner, { borderColor: colors.accent }, isResting && { borderColor: colors.warning }]}>
            <Ionicons 
              name={isResting ? 'star' : 'flame'} 
              size={20} 
              color={isResting ? colors.warning : colors.accent} 
            />
            <Text style={[styles.motivationalText, { color: isResting ? colors.warning : colors.accent }]}>
              {motivationalMessage}
            </Text>
          </View>
        )}

        {/* Instructions */}
        {!isResting && showInstructions && (
          <View style={[styles.instructionsContainer, { backgroundColor: colors.surface }]}>
            <TouchableOpacity
              style={styles.instructionsHeader}
              onPress={() => setShowInstructions(!showInstructions)}
            >
              <Text style={[styles.instructionsTitle, { color: colors.accent }]}>Instructions</Text>
              <Ionicons
                name={showInstructions ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={colors.accent}
              />
            </TouchableOpacity>
            {currentExercise.instructions.map((instruction, idx) => (
              <View key={idx} style={styles.instructionItem}>
                <View style={[styles.instructionNumber, { backgroundColor: phaseColor }]}>
                  <Text style={styles.instructionNumberText}>{idx + 1}</Text>
                </View>
                <Text style={[styles.instructionText, { color: colors.textSecondary }]}>{instruction}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Next Exercise Preview */}
        {nextExercisePreview && (
          <View style={[styles.nextPreview, { borderTopColor: colors.border }]}>
            <Text style={[styles.nextLabel, { color: colors.textMuted }]}>Up Next</Text>
            <View style={styles.nextExercise}>
              <Ionicons
                name={getExerciseIcon(nextExercisePreview)}
                size={24}
                color={colors.textMuted}
              />
              <Text style={[styles.nextExerciseName, { color: colors.textSecondary }]}>{nextExercisePreview.name}</Text>
            </View>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    marginRight: 4,
    fontSize: 14,
  },
  progressContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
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
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    marginBottom: 16,
  },
  exerciseName: {
    fontSize: 24,
    fontWeight: 'bold',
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
  },
  muscleTagText: {
    fontSize: 12,
  },
  repIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  repText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  adjustRow: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
    width: '100%',
  },
  adjustItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  adjustLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  adjustInput: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minWidth: 60,
  },
  adjustInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  adjustUnit: {
    fontSize: 12,
    fontWeight: '600',
  },
  adjustStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adjustValue: {
    fontSize: 15,
    fontWeight: '700',
    minWidth: 36,
    textAlign: 'center',
  },
  restTimerAdjust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  restContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  restTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 16,
  },
  restSubtitle: {
    fontSize: 16,
    marginTop: 8,
  },
  motivationalBanner: {
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  spotifyPausedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 6,
    opacity: 0.8,
  },
  spotifyPausedText: {
    fontSize: 11,
    color: '#1DB954',
    fontWeight: '600',
  },
  motivationalText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 10,
    flex: 1,
    lineHeight: 20,
  },
  instructionsContainer: {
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
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  nextPreview: {
    marginTop: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  nextLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  nextExercise: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nextExerciseName: {
    fontSize: 16,
    marginLeft: 12,
  },
  bottomSpacer: {
    height: 40,
  },
  overloadCard: {
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
  },
  overloadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  overloadTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  overloadMsg: {
    fontSize: 13,
    lineHeight: 18,
  },
  overloadTarget: {
    fontSize: 12,
    marginTop: 4,
  },
  logSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
  },
  logSetPanel: {
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
  },
  logInput: {
    flex: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    fontSize: 14,
    textAlign: 'center',
  },
  logSaveBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
