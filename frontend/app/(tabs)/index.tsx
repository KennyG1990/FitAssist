import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWorkoutStore } from '../../src/store/workoutStore';
import {
  WorkoutType,
  Intensity,
  MUSCLE_GROUP_DISPLAY,
  BODY_PARTS,
  getMuscleGroupsByBodyPart,
  MuscleGroup,
} from '../../src/data/exerciseDatabase';
import { useTutorialStore } from '../../src/store/tutorialStore';
import { TutorialTarget } from '../../src/components/tutorial/TutorialTarget';
import TutorialOverlay from '../../src/components/tutorial/TutorialOverlay';
import { useThemeStore } from '../../src/store/themeStore';
import { useAuth } from '../../src/context/AuthContext';

const { width } = Dimensions.get('window');

// Workout type config
const WORKOUT_TYPES: { type: WorkoutType; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { type: 'hiit', label: 'HIIT', icon: 'flash', color: '#FF6B6B' },
  { type: 'strength', label: 'Strength', icon: 'barbell', color: '#4ECDC4' },
  { type: 'cardio', label: 'Cardio', icon: 'heart', color: '#FF9F43' },
  { type: 'power', label: 'Power', icon: 'rocket', color: '#FFE66D' },
  { type: 'mobility', label: 'Mobility', icon: 'body', color: '#DDA0DD' },
];

const DURATIONS = [15, 20, 30, 45, 60];

// All muscle groups as flat chips
const ALL_MUSCLES: { id: MuscleGroup; name: string }[] = Object.entries(MUSCLE_GROUP_DISPLAY).map(
  ([id, data]) => ({ id: id as MuscleGroup, name: data.name })
);

function getReadinessScore(lastWorkoutDate: string | null, streakDays: number): { level: 'rest' | 'light' | 'ready'; label: string; color: string; icon: keyof typeof Ionicons.glyphMap } {
  if (!lastWorkoutDate) {
    return { level: 'ready', label: 'Ready to Train', color: '#4ECDC4', icon: 'checkmark-circle' };
  }
  const daysSince = Math.floor((Date.now() - new Date(lastWorkoutDate).getTime()) / 86400000);
  if (daysSince === 0) {
    return { level: 'rest', label: 'Rest & Recover', color: '#FF6B6B', icon: 'bed' };
  }
  if (daysSince === 1 && streakDays >= 3) {
    return { level: 'light', label: 'Go Light Today', color: '#FFE66D', icon: 'sunny' };
  }
  return { level: 'ready', label: 'Ready to Train', color: '#4ECDC4', icon: 'checkmark-circle' };
}

// Generate recent 30-day heatmap data
function getHeatmapData(workoutHistory: any[]): boolean[] {
  const today = new Date();
  const days: boolean[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toDateString();
    days.push(workoutHistory.some((w) => new Date(w.date).toDateString() === dateStr));
  }
  return days;
}

export default function Index() {
  const {
    selectedMuscleGroups,
    selectedWorkoutType,
    selectedIntensity,
    selectedDuration,
    toggleMuscleGroup,
    setWorkoutType,
    setIntensity,
    setDuration,
    generateWorkout,
    generateBlindWorkout,
    loadHistory,
    workoutHistory,
  } = useWorkoutStore();

  const { startTutorial, setScrollRef } = useTutorialStore();
  const { colors } = useThemeStore();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    loadHistory();
    checkTutorial();
    if (scrollRef.current) {
      setScrollRef(scrollRef as any);
    }
  }, []);

  const checkTutorial = async () => {
    const seen = await AsyncStorage.getItem('has_seen_tutorial');
    if (seen !== 'true') {
      startTutorial();
      await AsyncStorage.setItem('has_seen_tutorial', 'true');
    }
  };

  const handleGenerate = () => {
    generateWorkout();
    router.push('/workout-preview');
  };

  const handleBlindWorkout = () => {
    generateBlindWorkout();
    router.push('/workout-preview');
  };

  // Readiness
  const lastWorkout = workoutHistory.length > 0 ? workoutHistory[0].date : null;
  const streakDays = user?.streak_days || 0;
  const readiness = getReadinessScore(lastWorkout, streakDays);
  const heatmap = getHeatmapData(workoutHistory);
  const totalWorkouts = workoutHistory.length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Header Row */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.textMuted }]}>
              {new Date().getHours() < 12 ? 'Good Morning' : new Date().getHours() < 18 ? 'Good Afternoon' : 'Good Evening'}
            </Text>
            <Text style={[styles.appName, { color: colors.text }]}>FitAssist</Text>
          </View>
          <View style={styles.headerRight}>
            {user && (
              <View style={styles.coinBadge}>
                <Ionicons name="flash" size={14} color="#FFD700" />
                <Text style={styles.coinText}>{user.fit_coins || 0}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Readiness + Streak Row */}
        <View style={styles.dashRow}>
          <View style={[styles.readinessCard, { backgroundColor: `${readiness.color}15`, borderColor: `${readiness.color}40` }]}>
            <Ionicons name={readiness.icon} size={22} color={readiness.color} />
            <Text style={[styles.readinessText, { color: readiness.color }]}>{readiness.label}</Text>
          </View>
          <View style={[styles.streakCard, { backgroundColor: colors.surface }]}>
            <Text style={styles.streakEmoji}>🔥</Text>
            <Text style={[styles.streakNumber, { color: colors.text }]}>{streakDays}</Text>
            <Text style={[styles.streakLabel, { color: colors.textMuted }]}>day streak</Text>
          </View>
        </View>

        {/* 30-Day Heatmap */}
        <View style={[styles.heatmapCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.heatmapTitle, { color: colors.textMuted }]}>Last 30 Days</Text>
          <View style={styles.heatmapGrid}>
            {heatmap.map((active, i) => (
              <View
                key={i}
                style={[
                  styles.heatmapDot,
                  { backgroundColor: active ? '#4ECDC4' : colors.surfaceLight },
                ]}
              />
            ))}
          </View>
          <Text style={[styles.heatmapStat, { color: colors.textMuted }]}>
            {heatmap.filter(Boolean).length} workouts this month
          </Text>
        </View>

        {/* Quick Start */}
        <TouchableOpacity style={styles.quickStartBtn} onPress={handleBlindWorkout} activeOpacity={0.8}>
          <View style={styles.quickStartLeft}>
            <Ionicons name="shuffle" size={24} color="#121212" />
            <View style={styles.quickStartTextWrap}>
              <Text style={styles.quickStartTitle}>Quick Start</Text>
              <Text style={styles.quickStartSub}>Auto-generated workout</Text>
            </View>
          </View>
          <Ionicons name="arrow-forward" size={22} color="#121212" />
        </TouchableOpacity>

        {/* Muscle Groups - Flat Chips */}
        <TutorialTarget id="muscle_selector">
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Target Muscles</Text>
            <View style={styles.chipGrid}>
              {ALL_MUSCLES.map((muscle) => {
                const isSelected = selectedMuscleGroups.includes(muscle.id);
                return (
                  <TouchableOpacity
                    key={muscle.id}
                    style={[
                      styles.chip,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      isSelected && styles.chipSelected,
                    ]}
                    onPress={() => toggleMuscleGroup(muscle.id)}
                  >
                    <Text style={[styles.chipText, { color: colors.textSecondary }, isSelected && styles.chipTextSelected]}>
                      {muscle.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TutorialTarget>

        {/* Workout Type */}
        <TutorialTarget id="workout_type">
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Workout Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
              {WORKOUT_TYPES.map(({ type, label, icon, color }) => {
                const isSelected = selectedWorkoutType === type;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      isSelected && { borderColor: color, backgroundColor: `${color}18` },
                    ]}
                    onPress={() => setWorkoutType(type)}
                  >
                    <Ionicons name={icon} size={22} color={isSelected ? color : colors.textMuted} />
                    <Text style={[styles.typeLabel, { color: colors.textMuted }, isSelected && { color }]}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TutorialTarget>

        {/* Intensity + Duration - Compact */}
        <TutorialTarget id="intensity_section">
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Intensity & Duration</Text>
            
            {/* Intensity pills */}
            <View style={styles.pillRow}>
              {(['beginner', 'intermediate', 'advanced'] as Intensity[]).map((level) => {
                const isSelected = selectedIntensity === level;
                return (
                  <TouchableOpacity
                    key={level}
                    style={[styles.pill, { backgroundColor: colors.surface }, isSelected && styles.pillSelected]}
                    onPress={() => setIntensity(level)}
                  >
                    <Text style={[styles.pillText, { color: colors.textMuted }, isSelected && styles.pillTextSelected]}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Duration pills */}
            <View style={styles.pillRow}>
              {DURATIONS.map((dur) => {
                const isSelected = selectedDuration === dur;
                return (
                  <TouchableOpacity
                    key={dur}
                    style={[styles.pill, { backgroundColor: colors.surface }, isSelected && styles.pillSelected]}
                    onPress={() => setDuration(dur)}
                  >
                    <Text style={[styles.pillText, { color: colors.textMuted }, isSelected && styles.pillTextSelected]}>
                      {dur}min
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TutorialTarget>

        {/* Generate Button */}
        <TutorialTarget id="generate_button">
          <TouchableOpacity
            style={[styles.generateBtn, selectedMuscleGroups.length === 0 && styles.generateBtnDisabled]}
            onPress={handleGenerate}
            disabled={selectedMuscleGroups.length === 0}
            activeOpacity={0.8}
          >
            <Ionicons name="sparkles" size={22} color="#121212" />
            <Text style={styles.generateBtnText}>Generate Workout</Text>
          </TouchableOpacity>
        </TutorialTarget>

        {/* Quick Links */}
        <View style={styles.quickLinks}>
          <TouchableOpacity style={[styles.quickLink, { backgroundColor: colors.surface }]} onPress={() => router.push('/history')}>
            <Ionicons name="time-outline" size={20} color="#95E1D3" />
            <Text style={[styles.quickLinkText, { color: colors.textSecondary }]}>History</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickLink, { backgroundColor: colors.surface }]} onPress={() => router.push('/progress')}>
            <Ionicons name="trending-up-outline" size={20} color="#FFE66D" />
            <Text style={[styles.quickLinkText, { color: colors.textSecondary }]}>Progress</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickLink, { backgroundColor: colors.surface }]} onPress={() => router.push('/calendar' as any)}>
            <Ionicons name="calendar-outline" size={20} color="#9B59B6" />
            <Text style={[styles.quickLinkText, { color: colors.textSecondary }]}>Calendar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickLink, { backgroundColor: colors.surface }]} onPress={() => router.push('/weekly-planner' as any)}>
            <Ionicons name="list-outline" size={20} color="#4ECDC4" />
            <Text style={[styles.quickLinkText, { color: colors.textSecondary }]}>Planner</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      <TutorialOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  greeting: {
    fontSize: 13,
  },
  appName: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2800',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  coinText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
  },
  // Dashboard Row
  dashRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  readinessCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    gap: 8,
    borderWidth: 1,
  },
  readinessText: {
    fontSize: 14,
    fontWeight: '600',
  },
  streakCard: {
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    minWidth: 80,
  },
  streakEmoji: {
    fontSize: 18,
  },
  streakNumber: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  streakLabel: {
    fontSize: 10,
  },
  // Heatmap
  heatmapCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  heatmapTitle: {
    fontSize: 12,
    marginBottom: 8,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  heatmapDot: {
    width: (width - 32 - 28 - 4 * 14) / 15,
    height: (width - 32 - 28 - 4 * 14) / 15,
    borderRadius: 3,
    minWidth: 14,
    minHeight: 14,
    maxWidth: 22,
    maxHeight: 22,
  },
  heatmapStat: {
    fontSize: 11,
    marginTop: 8,
  },
  // Quick Start
  quickStartBtn: {
    backgroundColor: '#4ECDC4',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  quickStartLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickStartTextWrap: {},
  quickStartTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#121212',
  },
  quickStartSub: {
    fontSize: 12,
    color: '#0A4A44',
  },
  // Section
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  // Muscle Chips
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: '#4ECDC420',
    borderColor: '#4ECDC4',
  },
  chipText: {
    fontSize: 13,
  },
  chipTextSelected: {
    color: '#4ECDC4',
    fontWeight: '600',
  },
  // Type cards
  typeScroll: {
    marginHorizontal: -4,
  },
  typeCard: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    minWidth: 80,
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  // Intensity & Duration pills
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  pill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  pillSelected: {
    backgroundColor: '#4ECDC4',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pillTextSelected: {
    color: '#121212',
  },
  // Generate
  generateBtn: {
    backgroundColor: '#4ECDC4',
    borderRadius: 16,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 20,
  },
  generateBtnDisabled: {
    opacity: 0.4,
  },
  generateBtnText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#121212',
  },
  // Quick Links
  quickLinks: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  quickLink: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 4,
  },
  quickLinkText: {
    fontSize: 10,
    fontWeight: '600',
  },
});
