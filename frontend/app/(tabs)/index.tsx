import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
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
  getMuscleGroupsByBodyPart,
  MuscleGroup,
} from '../../src/data/exerciseDatabase';
import { useTutorialStore } from '../../src/store/tutorialStore';
import { TutorialTarget } from '../../src/components/tutorial/TutorialTarget';
import TutorialOverlay from '../../src/components/tutorial/TutorialOverlay';
import { useThemeStore } from '../../src/store/themeStore';
import { useAuth } from '../../src/context/AuthContext';
import BodyMap, { getRecoveryAdvice, getRecoveryStatus } from '../../src/components/BodyMap';

const { width } = Dimensions.get('window');

const WORKOUT_TYPES: { type: WorkoutType; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { type: 'hiit', label: 'HIIT', icon: 'flash', color: '#FF6B6B' },
  { type: 'strength', label: 'Strength', icon: 'barbell', color: '#4ECDC4' },
  { type: 'cardio', label: 'Cardio', icon: 'heart', color: '#FF9F43' },
  { type: 'power', label: 'Power', icon: 'rocket', color: '#FFE66D' },
  { type: 'mobility', label: 'Mobility', icon: 'body', color: '#DDA0DD' },
];

const DURATIONS = [15, 20, 30, 45, 60];

const BODY_CATEGORIES = [
  { id: 'Upper Body', icon: 'body-outline' as keyof typeof Ionicons.glyphMap, color: '#4ECDC4' },
  { id: 'Core', icon: 'fitness-outline' as keyof typeof Ionicons.glyphMap, color: '#FFE66D' },
  { id: 'Lower Body', icon: 'walk-outline' as keyof typeof Ionicons.glyphMap, color: '#FF9F43' },
];

// Meta groups that shouldn't appear in fine-tune chips
const META_GROUPS = new Set(['full_body', 'mobility', 'core', 'balance', 'cardio']);

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Calculate days since a muscle group was last worked
function getMuscleRecoveryMap(workoutHistory: any[]): Record<string, any> {
  const now = new Date();
  const map: Record<string, any> = {};
  
  // Initialize all muscles as never worked
  for (const key of Object.keys(MUSCLE_GROUP_DISPLAY)) {
    map[key] = { muscleGroup: key, daysSinceWorked: -1, status: 'fresh', color: '#2D2D2D' };
  }
  
  // Walk through history to find most recent workout for each muscle
  for (const workout of workoutHistory) {
    const workoutDate = new Date(workout.date);
    const daysDiff = Math.floor((now.getTime() - workoutDate.getTime()) / 86400000);
    
    for (const mg of workout.muscleGroups) {
      if (map[mg] && (map[mg].daysSinceWorked < 0 || daysDiff < map[mg].daysSinceWorked)) {
        map[mg].daysSinceWorked = daysDiff;
        map[mg].status = getRecoveryStatus(daysDiff);
      }
    }
  }
  
  return map;
}

function getMinDaysForGroup(groups: string[], recoveryMap: Record<string, any>): number {
  let min = -1;
  for (const g of groups) {
    const rec = recoveryMap[g];
    if (rec && rec.daysSinceWorked >= 0) {
      if (min < 0 || rec.daysSinceWorked < min) min = rec.daysSinceWorked;
    }
  }
  return min;
}

function getReadinessScore(lastWorkoutDate: string | null, streakDays: number) {
  if (!lastWorkoutDate) return { label: 'Ready to Train', color: '#4ECDC4', icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap };
  const daysSince = Math.floor((Date.now() - new Date(lastWorkoutDate).getTime()) / 86400000);
  if (daysSince === 0) return { label: 'Rest & Recover', color: '#FF6B6B', icon: 'bed' as keyof typeof Ionicons.glyphMap };
  if (daysSince === 1 && streakDays >= 3) return { label: 'Go Light Today', color: '#FFE66D', icon: 'sunny' as keyof typeof Ionicons.glyphMap };
  return { label: 'Ready to Train', color: '#4ECDC4', icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap };
}

function getHeatmapData(workoutHistory: any[]): boolean[] {
  const today = new Date();
  const days: boolean[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(workoutHistory.some((w: any) => new Date(w.date).toDateString() === d.toDateString()));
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
    setUserEquipment,
  } = useWorkoutStore();

  const { startTutorial, setScrollRef } = useTutorialStore();
  const { colors } = useThemeStore();
  const { user, getToken } = useAuth();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  useEffect(() => {
    loadHistory();
    checkTutorial();
    loadEquipment();
    if (scrollRef.current) {
      setScrollRef(scrollRef as any);
    }
  }, []);

  const loadEquipment = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/equipment/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUserEquipment(data.equipment || []);
      }
    } catch (e) {
      // Silently fail - workouts will include all exercises
    }
  };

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

  // Select all muscles in a body category
  const handleSelectCategory = (categoryId: string) => {
    const muscles = getMuscleGroupsByBodyPart(categoryId);
    const allSelected = muscles.every((m) => selectedMuscleGroups.includes(m));
    
    if (allSelected) {
      // Deselect all in this category
      muscles.forEach((m) => {
        if (selectedMuscleGroups.includes(m)) toggleMuscleGroup(m);
      });
    } else {
      // Select all in this category
      muscles.forEach((m) => {
        if (!selectedMuscleGroups.includes(m)) toggleMuscleGroup(m);
      });
    }
  };

  // Toggle expand/collapse for a category's muscle detail panel
  const handleToggleExpand = (categoryId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedCategory((prev) => (prev === categoryId ? null : categoryId));
  };

  // Get only real anatomical muscle groups for a body part (filter out meta groups)
  const getFineTuneMuscles = (bodyPart: string): MuscleGroup[] => {
    return getMuscleGroupsByBodyPart(bodyPart).filter((m) => !META_GROUPS.has(m));
  };

  // Count selected muscles in a category
  const getSelectedCountForCategory = (categoryId: string): number => {
    const muscles = getFineTuneMuscles(categoryId);
    return muscles.filter((m) => selectedMuscleGroups.includes(m)).length;
  };

  const isCategorySelected = (categoryId: string) => {
    const muscles = getMuscleGroupsByBodyPart(categoryId);
    return muscles.length > 0 && muscles.every((m) => selectedMuscleGroups.includes(m));
  };

  const isCategoryPartial = (categoryId: string) => {
    const muscles = getMuscleGroupsByBodyPart(categoryId);
    return muscles.some((m) => selectedMuscleGroups.includes(m)) && !muscles.every((m) => selectedMuscleGroups.includes(m));
  };

  // Recovery data
  const recoveryMap = useMemo(() => getMuscleRecoveryMap(workoutHistory), [workoutHistory]);
  
  const upperMuscles = getMuscleGroupsByBodyPart('Upper Body');
  const coreMuscles = getMuscleGroupsByBodyPart('Core');
  const lowerMuscles = getMuscleGroupsByBodyPart('Lower Body');
  
  const upperDays = getMinDaysForGroup(upperMuscles, recoveryMap);
  const coreDays = getMinDaysForGroup(coreMuscles, recoveryMap);
  const lowerDays = getMinDaysForGroup(lowerMuscles, recoveryMap);
  
  const recoveryAdvice = getRecoveryAdvice(upperDays, coreDays, lowerDays);

  // Readiness & Heatmap
  const lastWorkout = workoutHistory.length > 0 ? workoutHistory[0].date : null;
  const streakDays = user?.streak_days || 0;
  const readiness = getReadinessScore(lastWorkout, streakDays);
  const heatmap = getHeatmapData(workoutHistory);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.textMuted }]}>
              {new Date().getHours() < 12 ? 'Good Morning' : new Date().getHours() < 18 ? 'Good Afternoon' : 'Good Evening'}
            </Text>
            <Text style={[styles.appName, { color: colors.text }]}>FitAssist</Text>
          </View>
          {user && (
            <View style={styles.coinBadge}>
              <Ionicons name="flash" size={14} color="#FFD700" />
              <Text style={styles.coinText}>{user.fit_coins || 0}</Text>
            </View>
          )}
        </View>

        {/* Readiness + Streak */}
        <TutorialTarget id="readiness_area">
          <View style={styles.dashRow}>
            <View style={[styles.readinessCard, { backgroundColor: `${readiness.color}15`, borderColor: `${readiness.color}40` }]}>
              <Ionicons name={readiness.icon} size={20} color={readiness.color} />
              <Text style={[styles.readinessText, { color: readiness.color }]}>{readiness.label}</Text>
            </View>
            <View style={[styles.streakCard, { backgroundColor: colors.surface }]}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={[styles.streakNum, { color: colors.text }]}>{streakDays}</Text>
            </View>
          </View>

          {/* 30-Day Heatmap */}
          <View style={[styles.heatmapCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.heatmapTitle, { color: colors.textMuted }]}>Last 30 Days</Text>
            <View style={styles.heatmapGrid}>
              {heatmap.map((active, i) => (
                <View key={i} style={[styles.heatmapDot, { backgroundColor: active ? '#4ECDC4' : colors.surfaceLight }]} />
              ))}
            </View>
          </View>
        </TutorialTarget>

        {/* Quick Start */}
        <TouchableOpacity style={styles.quickStartBtn} onPress={handleBlindWorkout} activeOpacity={0.8}>
          <Ionicons name="shuffle" size={22} color="#121212" />
          <Text style={styles.quickStartTitle}>Quick Start</Text>
          <Ionicons name="arrow-forward" size={20} color="#121212" />
        </TouchableOpacity>

        {/* Body Map + Muscle Selector */}
        <TutorialTarget id="muscle_selector">
          <View style={[styles.bodySection, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Target Muscles</Text>
            
            {/* Recovery Advice */}
            <View style={styles.adviceRow}>
              <Ionicons name="bulb-outline" size={14} color="#FFE66D" />
              <Text style={[styles.adviceText, { color: colors.textMuted }]}>{recoveryAdvice}</Text>
            </View>

            {/* Body Map SVG */}
            <TutorialTarget id="body_map_area">
              <BodyMap muscleRecovery={recoveryMap} />
            </TutorialTarget>

            {/* 3 Category Buttons */}
            <View style={styles.categoryRow}>
              {BODY_CATEGORIES.map((cat) => {
                const selected = isCategorySelected(cat.id);
                const partial = isCategoryPartial(cat.id);
                const isExpanded = expandedCategory === cat.id;
                const selCount = getSelectedCountForCategory(cat.id);
                const totalCount = getFineTuneMuscles(cat.id).length;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryBtn,
                      { borderColor: colors.border },
                      selected && { backgroundColor: `${cat.color}20`, borderColor: cat.color },
                      partial && { borderColor: cat.color, borderStyle: 'dashed' as any },
                      isExpanded && { borderColor: cat.color },
                    ]}
                    onPress={() => handleToggleExpand(cat.id)}
                    data-testid={`category-btn-${cat.id.toLowerCase().replace(' ', '-')}`}
                  >
                    <Ionicons name={cat.icon} size={22} color={selected || partial ? cat.color : colors.textMuted} />
                    <Text style={[styles.categoryLabel, { color: colors.textMuted }, (selected || partial) && { color: cat.color, fontWeight: 'bold' }]}>
                      {cat.id}
                    </Text>
                    {(selected || partial) && (
                      <Text style={[styles.categoryCount, { color: cat.color }]}>{selCount}/{totalCount}</Text>
                    )}
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={14}
                      color={selected || partial ? cat.color : colors.textMuted}
                      style={{ marginTop: 2 }}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Expandable Muscle Group Detail Panel */}
            {expandedCategory && (
              <View style={[styles.musclePanel, { backgroundColor: colors.surfaceLight }]}>
                {/* Select All / Clear row */}
                <View style={styles.panelHeader}>
                  <Text style={[styles.panelTitle, { color: colors.text }]}>
                    {expandedCategory}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleSelectCategory(expandedCategory)}
                    style={[styles.selectAllBtn, { borderColor: colors.border }]}
                    data-testid={`select-all-${expandedCategory.toLowerCase().replace(' ', '-')}`}
                  >
                    <Text style={[styles.selectAllText, { color: colors.accent }]}>
                      {isCategorySelected(expandedCategory) ? 'Clear All' : 'Select All'}
                    </Text>
                  </TouchableOpacity>
                </View>
                {/* Individual muscle chips */}
                <View style={styles.chipGrid}>
                  {getFineTuneMuscles(expandedCategory).map((muscle) => {
                    const isSelected = selectedMuscleGroups.includes(muscle);
                    const displayInfo = MUSCLE_GROUP_DISPLAY[muscle];
                    const catColor = BODY_CATEGORIES.find((c) => c.id === expandedCategory)?.color || '#4ECDC4';
                    return (
                      <TouchableOpacity
                        key={muscle}
                        style={[
                          styles.muscleChip,
                          { borderColor: colors.border, backgroundColor: colors.surface },
                          isSelected && { backgroundColor: `${catColor}25`, borderColor: catColor },
                        ]}
                        onPress={() => toggleMuscleGroup(muscle)}
                        data-testid={`muscle-chip-${muscle}`}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: colors.textMuted },
                            isSelected && { color: catColor, fontWeight: '600' },
                          ]}
                        >
                          {displayInfo?.name || muscle}
                        </Text>
                        {isSelected && <Ionicons name="checkmark" size={14} color={catColor} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Selected count */}
            {selectedMuscleGroups.length > 0 && (
              <Text style={[styles.selectedCount, { color: colors.accent }]}>
                {selectedMuscleGroups.length} muscles selected
              </Text>
            )}
          </View>
        </TutorialTarget>

        {/* Workout Type */}
        <TutorialTarget id="workout_type">
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Workout Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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

        {/* Intensity + Duration */}
        <TutorialTarget id="intensity_section">
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Intensity & Duration</Text>
            <View style={styles.pillRow}>
              {(['beginner', 'intermediate', 'advanced'] as Intensity[]).map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[styles.pill, { backgroundColor: colors.surface }, selectedIntensity === level && styles.pillSelected]}
                  onPress={() => setIntensity(level)}
                >
                  <Text style={[styles.pillText, { color: colors.textMuted }, selectedIntensity === level && styles.pillTextSelected]}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.pillRow}>
              {DURATIONS.map((dur) => (
                <TouchableOpacity
                  key={dur}
                  style={[styles.pill, { backgroundColor: colors.surface }, selectedDuration === dur && styles.pillSelected]}
                  onPress={() => setDuration(dur)}
                >
                  <Text style={[styles.pillText, { color: colors.textMuted }, selectedDuration === dur && styles.pillTextSelected]}>
                    {dur}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TutorialTarget>

        {/* Generate */}
        <TutorialTarget id="generate_button">
          <TouchableOpacity
            style={[styles.generateBtn, selectedMuscleGroups.length === 0 && { opacity: 0.4 }]}
            onPress={handleGenerate}
            disabled={selectedMuscleGroups.length === 0}
          >
            <Ionicons name="sparkles" size={22} color="#121212" />
            <Text style={styles.generateText}>Generate Workout</Text>
          </TouchableOpacity>
        </TutorialTarget>

        {/* Quick Links */}
        <View style={styles.quickLinks}>
          {[
            { label: 'History', icon: 'time-outline', route: '/history', color: '#95E1D3' },
            { label: 'Progress', icon: 'trending-up-outline', route: '/progress', color: '#FFE66D' },
            { label: 'Calendar', icon: 'calendar-outline', route: '/calendar', color: '#9B59B6' },
            { label: 'Planner', icon: 'list-outline', route: '/weekly-planner', color: '#4ECDC4' },
          ].map((item) => (
            <TouchableOpacity key={item.label} style={[styles.quickLink, { backgroundColor: colors.surface }]} onPress={() => router.push(item.route as any)}>
              <Ionicons name={item.icon as any} size={18} color={item.color} />
              <Text style={[styles.quickLinkText, { color: colors.textSecondary }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      <TutorialOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  greeting: { fontSize: 13 },
  appName: { fontSize: 26, fontWeight: 'bold' },
  coinBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2D2800', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, gap: 4 },
  coinText: { color: '#FFD700', fontSize: 14, fontWeight: 'bold' },
  
  dashRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  readinessCard: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 14, gap: 8, borderWidth: 1 },
  readinessText: { fontSize: 14, fontWeight: '600' },
  streakCard: { alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 14, flexDirection: 'row', gap: 6 },
  streakEmoji: { fontSize: 18 },
  streakNum: { fontSize: 20, fontWeight: 'bold' },
  
  heatmapCard: { borderRadius: 14, padding: 12, marginBottom: 12 },
  heatmapTitle: { fontSize: 11, marginBottom: 6 },
  heatmapGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  heatmapDot: { width: 18, height: 18, borderRadius: 3 },
  
  quickStartBtn: { backgroundColor: '#4ECDC4', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 16 },
  quickStartTitle: { fontSize: 16, fontWeight: 'bold', color: '#121212', flex: 1 },
  
  bodySection: { borderRadius: 16, padding: 16, marginBottom: 16 },
  adviceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, paddingHorizontal: 4 },
  adviceText: { fontSize: 12, flex: 1 },
  
  categoryRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  categoryBtn: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, gap: 3 },
  categoryLabel: { fontSize: 11 },
  categoryCount: { fontSize: 10, fontWeight: '600' },
  selectedCount: { fontSize: 12, textAlign: 'center', marginTop: 8 },
  
  musclePanel: { marginTop: 10, borderRadius: 12, padding: 12, overflow: 'hidden' },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  panelTitle: { fontSize: 13, fontWeight: '700' },
  selectAllBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  selectAllText: { fontSize: 12, fontWeight: '600' },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  muscleChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, gap: 5 },
  chipText: { fontSize: 12 },
  
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10 },
  
  typeCard: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, marginRight: 8, borderWidth: 1, minWidth: 74 },
  typeLabel: { fontSize: 11, fontWeight: '600', marginTop: 4 },
  
  pillRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  pill: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  pillSelected: { backgroundColor: '#4ECDC4' },
  pillText: { fontSize: 13, fontWeight: '600' },
  pillTextSelected: { color: '#121212' },
  
  generateBtn: { backgroundColor: '#4ECDC4', borderRadius: 16, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 16 },
  generateText: { fontSize: 17, fontWeight: 'bold', color: '#121212' },
  
  quickLinks: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  quickLink: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, gap: 4 },
  quickLinkText: { fontSize: 10, fontWeight: '600' },
});
