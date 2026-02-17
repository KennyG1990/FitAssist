import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWorkoutStore } from '../../src/store/workoutStore';
import {
  WorkoutType,
  Intensity,
  MUSCLE_GROUP_DISPLAY,
  BODY_PARTS,
  getMuscleGroupsByBodyPart,
} from '../../src/data/exerciseDatabase';
import TodaysWorkoutCard from '../../src/components/TodaysWorkoutCard';
import BodyPartQuickSelect from '../../src/components/BodyPartQuickSelect';
import { useTutorialStore } from '../../src/store/tutorialStore';
import { TutorialTarget } from '../../src/components/tutorial/TutorialTarget';
import TutorialOverlay from '../../src/components/tutorial/TutorialOverlay';
import { useThemeStore } from '../../src/store/themeStore';

const { width } = Dimensions.get('window');

const WORKOUT_TYPES: { type: WorkoutType; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { type: 'hiit', label: 'HIIT', icon: 'flash-outline', color: '#FF6B6B' },
  { type: 'cardio', label: 'Cardio', icon: 'heart-outline', color: '#4ECDC4' },
  { type: 'interval', label: 'Interval', icon: 'timer-outline', color: '#9B59B6' },
  { type: 'power', label: 'Power', icon: 'rocket-outline', color: '#FFE66D' },
  { type: 'strength', label: 'Strength', icon: 'barbell-outline', color: '#95E1D3' },
  { type: 'mobility', label: 'Mobility', icon: 'body-outline', color: '#DDA0DD' },
];

const INTENSITIES: { level: Intensity; label: string; description: string }[] = [
  { level: 'beginner', label: 'Beginner', description: 'New to exercise' },
  { level: 'intermediate', label: 'Intermediate', description: 'Regular exerciser' },
  { level: 'advanced', label: 'Advanced', description: 'Experienced athlete' },
];

const DURATIONS = [15, 20, 30, 45, 60];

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
    getRecentMuscleGroups,
    workoutHistory,
  } = useWorkoutStore();

  const { startTutorial, hasSeenTutorial, setHasSeenTutorial, setScrollRef } = useTutorialStore();
  const { colors } = useThemeStore();
  const scrollRef = useRef<ScrollView>(null);

  const [expandedBodyPart, setExpandedBodyPart] = useState<string | null>('Upper Body');
  const recentMuscles = getRecentMuscleGroups();

  useEffect(() => {
    loadHistory();
    checkTutorial();
    if (scrollRef.current) {
      setScrollRef(scrollRef);
    }
  }, []);

  const checkTutorial = async () => {
    try {
      const seen = await AsyncStorage.getItem('has_seen_tutorial');
      if (seen !== 'true') {
        startTutorial();
        await AsyncStorage.setItem('has_seen_tutorial', 'true');
        setHasSeenTutorial(true);
      }
    } catch (e) {
      console.error(e);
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

  const renderMuscleGroupSelector = () => {
    return BODY_PARTS.map((bodyPart) => {
      const muscleGroups = getMuscleGroupsByBodyPart(bodyPart);
      const isExpanded = expandedBodyPart === bodyPart;
      const selectedCount = muscleGroups.filter((mg) =>
        selectedMuscleGroups.includes(mg)
      ).length;

      return (
        <View key={bodyPart} style={styles.bodyPartSection}>
          <TouchableOpacity
            style={styles.bodyPartHeader}
            onPress={() => setExpandedBodyPart(isExpanded ? null : bodyPart)}
          >
            <View style={styles.bodyPartTitleContainer}>
              <Ionicons
                name={
                  bodyPart === 'Upper Body'
                    ? 'body-outline'
                    : bodyPart === 'Core'
                    ? 'fitness-outline'
                    : 'walk-outline'
                }
                size={24}
                color="#4ECDC4"
              />
              <Text style={styles.bodyPartTitle}>{bodyPart}</Text>
              {selectedCount > 0 && (
                <View style={styles.selectedBadge}>
                  <Text style={styles.selectedBadgeText}>{selectedCount}</Text>
                </View>
              )}
            </View>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={24}
              color="#666"
            />
          </TouchableOpacity>

          {isExpanded && (
            <View style={styles.muscleGroupGrid}>
              {muscleGroups.map((mg) => {
                const isSelected = selectedMuscleGroups.includes(mg);
                const isRecent = recentMuscles.includes(mg);

                return (
                  <TouchableOpacity
                    key={mg}
                    style={[
                      styles.muscleGroupChip,
                      isSelected && styles.muscleGroupChipSelected,
                      isRecent && !isSelected && styles.muscleGroupChipRecent,
                    ]}
                    onPress={() => toggleMuscleGroup(mg)}
                  >
                    <Text
                      style={[
                        styles.muscleGroupText,
                        isSelected && styles.muscleGroupTextSelected,
                      ]}
                    >
                      {MUSCLE_GROUP_DISPLAY[mg].name}
                    </Text>
                    {isRecent && !isSelected && (
                      <View style={styles.recentDot} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      );
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle={colors.background === '#121212' ? 'light-content' : 'dark-content'} />
        <ScrollView ref={scrollRef} style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Ionicons name="fitness" size={36} color="#4ECDC4" />
            <Text style={styles.logoText}>FitAssist</Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.push('/notebook' as any)}
            >
              <Ionicons name="book-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.push('/community' as any)}
            >
              <Ionicons name="people-circle-outline" size={26} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.push('/profile' as any)}
            >
              <Ionicons name="person-circle-outline" size={26} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.push('/history')}
            >
              <Ionicons name="time-outline" size={24} color="#FFFFFF" />
              {workoutHistory.length > 0 && (
                <View style={styles.historyBadge}>
                  <Text style={styles.historyBadgeText}>{workoutHistory.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Access Menu */}
        <View style={styles.quickAccessMenu}>
          <TouchableOpacity
            style={[styles.quickAccessButton, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/weekly-planner' as any)}
          >
            <Ionicons name="calendar" size={22} color="#4ECDC4" />
            <Text style={[styles.quickAccessText, { color: colors.text }]}>Weekly Plan</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickAccessButton, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/calendar' as any)}
          >
            <Ionicons name="calendar-outline" size={22} color="#9B59B6" />
            <Text style={[styles.quickAccessText, { color: colors.text }]}>Calendar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickAccessButton, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/progress')}
          >
            <Ionicons name="trending-up" size={22} color="#FFE66D" />
            <Text style={[styles.quickAccessText, { color: colors.text }]}>Progress</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickAccessButton, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/history')}
          >
            <Ionicons name="time" size={22} color="#95E1D3" />
            <Text style={[styles.quickAccessText, { color: colors.text }]}>History</Text>
          </TouchableOpacity>
        </View>

        {/* Today's Workout Card */}
        <TodaysWorkoutCard />

        {/* Blind Workout Button - Quick Start */}
        <TouchableOpacity style={styles.blindWorkoutButton} onPress={handleBlindWorkout}>
          <View style={styles.blindWorkoutContent}>
            <View style={styles.blindWorkoutIcon}>
              <Ionicons name="shuffle" size={32} color="#121212" />
            </View>
            <View style={styles.blindWorkoutTextContainer}>
              <Text style={styles.blindWorkoutTitle}>Blind Workout</Text>
              <Text style={styles.blindWorkoutSubtitle}>
                Surprise me! Auto-generates a workout avoiding recent muscles
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#121212" />
        </TouchableOpacity>

        {/* Recent muscles warning */}
        {recentMuscles.length > 0 && (
          <View style={styles.warningBanner}>
            <Ionicons name="alert-circle-outline" size={20} color="#FFE66D" />
            <Text style={styles.warningText} numberOfLines={2}>
              Recently trained (last 2 days): {recentMuscles.slice(0, 5).map(mg => MUSCLE_GROUP_DISPLAY[mg].name).join(', ')}
              {recentMuscles.length > 5 && ` +${recentMuscles.length - 5} more`}
            </Text>
          </View>
        )}

        {/* Section: Muscle Groups */}
        <TutorialTarget id="muscle_selector">
            <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
                <Ionicons name="body-outline" size={20} color={colors.accent} /> Target Muscle Groups
            </Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
                Select the areas you want to focus on
            </Text>
            <BodyPartQuickSelect />
            {renderMuscleGroupSelector()}
            </View>
        </TutorialTarget>

        {/* Section: Workout Type */}
        <TutorialTarget id="workout_type">
            <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
                <Ionicons name="flash-outline" size={20} color={colors.accent} /> Workout Type
            </Text>
            <View style={styles.workoutTypeGrid}>
                {WORKOUT_TYPES.map(({ type, label, icon, color }) => (
                <TouchableOpacity
                    key={type}
                    style={[
                    styles.workoutTypeCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    selectedWorkoutType === type && {
                        borderColor: color,
                        backgroundColor: `${color}20`,
                    },
                    ]}
                    onPress={() => setWorkoutType(type)}
                >
                    <Ionicons
                    name={icon}
                    size={28}
                    color={selectedWorkoutType === type ? color : colors.textMuted}
                    />
                    <Text
                    style={[
                        styles.workoutTypeLabel,
                        { color: colors.textMuted },
                        selectedWorkoutType === type && { color },
                    ]}
                    >
                    {label}
                    </Text>
                </TouchableOpacity>
                ))}
            </View>
            </View>
        </TutorialTarget>

        {/* Section: Intensity */}
        <TutorialTarget id="intensity_section">
            <View>
                <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="speedometer-outline" size={20} color={colors.accent} /> Intensity
                </Text>
                <View style={styles.intensityContainer}>
                    {INTENSITIES.map(({ level, label, description }) => (
                    <TouchableOpacity
                        key={level}
                        style={[
                        styles.intensityCard,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                        selectedIntensity === level && styles.intensityCardSelected,
                        ]}
                        onPress={() => setIntensity(level)}
                    >
                        <Text
                        style={[
                            styles.intensityLabel,
                            { color: colors.textSecondary },
                            selectedIntensity === level && styles.intensityLabelSelected,
                        ]}
                        >
                        {label}
                        </Text>
                        <Text style={[styles.intensityDescription, { color: colors.textMuted }]}>{description}</Text>
                    </TouchableOpacity>
                    ))}
                </View>
                </View>

                {/* Section: Duration */}
                <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="timer-outline" size={20} color={colors.accent} /> Duration
                </Text>
                <View style={styles.durationContainer}>
                    {DURATIONS.map((duration) => (
                    <TouchableOpacity
                        key={duration}
                        style={[
                        styles.durationChip,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                        selectedDuration === duration && styles.durationChipSelected,
                        ]}
                        onPress={() => setDuration(duration)}
                    >
                        <Text
                        style={[
                            styles.durationText,
                            { color: colors.textSecondary },
                            selectedDuration === duration && styles.durationTextSelected,
                        ]}
                        >
                        {duration}
                        </Text>
                        <Text
                        style={[
                            styles.durationUnit,
                            { color: colors.textMuted },
                            selectedDuration === duration && styles.durationTextSelected,
                        ]}
                        >
                        min
                        </Text>
                    </TouchableOpacity>
                    ))}
                </View>
                </View>
            </View>
        </TutorialTarget>

        {/* Summary */}
        <View style={[styles.summarySection, { backgroundColor: colors.surface }]}>
          <Text style={[styles.summaryTitle, { color: colors.text }]}>Your Workout</Text>
          <View style={styles.summaryRow}>
            <Ionicons name="body" size={18} color={colors.accent} />
            <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
              {selectedMuscleGroups.length > 0
                ? selectedMuscleGroups
                    .map((mg) => MUSCLE_GROUP_DISPLAY[mg].name)
                    .join(', ')
                : 'No muscles selected'}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Ionicons name="flash" size={18} color="#FFE66D" />
            <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
              {WORKOUT_TYPES.find((w) => w.type === selectedWorkoutType)?.label} - {selectedIntensity}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Ionicons name="time" size={18} color="#95E1D3" />
            <Text style={[styles.summaryText, { color: colors.textSecondary }]}>{selectedDuration} minutes</Text>
          </View>
        </View>

        {/* Generate Button */}
        <TutorialTarget id="generate_button">
            <TouchableOpacity
            style={[
                styles.generateButton,
                selectedMuscleGroups.length === 0 && styles.generateButtonDisabled,
            ]}
            onPress={handleGenerate}
            disabled={selectedMuscleGroups.length === 0}
            >
            <Ionicons name="sparkles" size={24} color="#121212" />
            <Text style={styles.generateButtonText}>Generate Workout</Text>
            </TouchableOpacity>
        </TutorialTarget>

        <View style={styles.bottomSpacer} />
      </ScrollView>
      </SafeAreaView>
      <TutorialOverlay />
    </View>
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
    marginTop: 8,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 10,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerButton: {
    position: 'relative',
    padding: 8,
  },
  historyBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#4ECDC4',
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyBadgeText: {
    color: '#121212',
    fontSize: 10,
    fontWeight: 'bold',
  },
  quickAccessMenu: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  quickAccessButton: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  quickAccessText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },
  blindWorkoutButton: {
    backgroundColor: '#FFE66D',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  blindWorkoutContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  blindWorkoutIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  blindWorkoutTextContainer: {
    flex: 1,
  },
  blindWorkoutTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#121212',
    marginBottom: 2,
  },
  blindWorkoutSubtitle: {
    fontSize: 12,
    color: '#4A4A00',
    lineHeight: 16,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D1A',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  warningText: {
    color: '#FFE66D',
    marginLeft: 8,
    flex: 1,
    fontSize: 13,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#666',
    marginBottom: 12,
  },
  bodyPartSection: {
    marginBottom: 8,
  },
  bodyPartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    padding: 12,
    borderRadius: 12,
  },
  bodyPartTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bodyPartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 10,
  },
  selectedBadge: {
    backgroundColor: '#4ECDC4',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 10,
  },
  selectedBadgeText: {
    color: '#121212',
    fontSize: 12,
    fontWeight: 'bold',
  },
  muscleGroupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 12,
    paddingHorizontal: 4,
    gap: 8,
  },
  muscleGroupChip: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#3D3D3D',
    flexDirection: 'row',
    alignItems: 'center',
  },
  muscleGroupChipSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  muscleGroupChipRecent: {
    borderColor: '#FFE66D',
    borderStyle: 'dashed',
  },
  muscleGroupText: {
    color: '#CCCCCC',
    fontSize: 14,
  },
  muscleGroupTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  recentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFE66D',
    marginLeft: 6,
  },
  horizontalScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  workoutTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  workoutTypeCard: {
    width: '31%',
    aspectRatio: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  workoutTypeLabel: {
    color: '#666',
    marginTop: 6,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  intensityContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  intensityCard: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  intensityCardSelected: {
    borderColor: '#4ECDC4',
    backgroundColor: '#1A2A2A',
  },
  intensityLabel: {
    color: '#CCCCCC',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  intensityLabelSelected: {
    color: '#4ECDC4',
  },
  intensityDescription: {
    color: '#666',
    fontSize: 11,
  },
  durationContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  durationChip: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  durationChipSelected: {
    borderColor: '#4ECDC4',
    backgroundColor: '#1A2A2A',
  },
  durationText: {
    color: '#CCCCCC',
    fontSize: 20,
    fontWeight: 'bold',
  },
  durationTextSelected: {
    color: '#4ECDC4',
  },
  durationUnit: {
    color: '#666',
    fontSize: 12,
  },
  summarySection: {
    backgroundColor: '#1E1E1E',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryText: {
    color: '#CCCCCC',
    marginLeft: 10,
    flex: 1,
    fontSize: 14,
  },
  generateButton: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    marginBottom: 8,
  },
  generateButtonDisabled: {
    backgroundColor: '#2D2D2D',
    opacity: 0.6,
  },
  generateButtonText: {
    color: '#121212',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  bottomSpacer: {
    height: 40,
  },
});
