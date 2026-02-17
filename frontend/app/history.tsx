import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWorkoutStore, CompletedWorkout } from '../src/store/workoutStore';
import { MUSCLE_GROUP_DISPLAY, WorkoutType, MuscleGroup } from '../src/data/exerciseDatabase';
import ShareWorkoutModal from '../src/components/ShareWorkoutModal';
import { useThemeStore } from '../src/store/themeStore';

const WORKOUT_TYPE_COLORS: Record<WorkoutType, string> = {
  hiit: '#FF6B6B',
  cardio: '#4ECDC4',
  power: '#FFE66D',
  strength: '#95E1D3',
  mobility: '#DDA0DD',
};

const WORKOUT_TYPE_ICONS: Record<WorkoutType, keyof typeof Ionicons.glyphMap> = {
  hiit: 'flash-outline',
  cardio: 'heart-outline',
  power: 'rocket-outline',
  strength: 'barbell-outline',
  mobility: 'body-outline',
};

export default function History() {
  const { workoutHistory, loadHistory, clearHistory } = useWorkoutStore();
  const [shareWorkout, setShareWorkout] = useState<CompletedWorkout | null>(null);
  const { colors } = useThemeStore();

  useEffect(() => {
    loadHistory();
  }, []);

  const handleClearHistory = () => {
    Alert.alert(
      'Clear History?',
      'This will delete all your workout history. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: clearHistory,
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  // Group workouts by date
  const groupedWorkouts = workoutHistory.reduce((groups, workout) => {
    const date = new Date(workout.date).toDateString();
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(workout);
    return groups;
  }, {} as Record<string, typeof workoutHistory>);

  const dateGroups = Object.entries(groupedWorkouts);

  // Calculate stats
  const totalWorkouts = workoutHistory.length;
  const totalMinutes = workoutHistory.reduce((sum, w) => sum + w.duration, 0);
  const thisWeekWorkouts = workoutHistory.filter((w) => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return new Date(w.date) >= weekAgo;
  }).length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Workout History</Text>
        {workoutHistory.length > 0 && (
          <TouchableOpacity onPress={handleClearHistory} style={styles.clearButton}>
            <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Stats Summary */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="fitness" size={24} color={colors.accent} />
            <Text style={[styles.statValue, { color: colors.text }]}>{totalWorkouts}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total Workouts</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="time" size={24} color={colors.warning} />
            <Text style={[styles.statValue, { color: colors.text }]}>{totalMinutes}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total Minutes</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="calendar" size={24} color="#95E1D3" />
            <Text style={[styles.statValue, { color: colors.text }]}>{thisWeekWorkouts}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>This Week</Text>
          </View>
        </View>

        {/* Workout List */}
        {workoutHistory.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="barbell-outline" size={64} color={colors.surfaceLight} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No workouts yet</Text>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Complete your first workout to see it here!
            </Text>
            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: colors.accent }]}
              onPress={() => router.replace('/')}
            >
              <Text style={styles.startButtonText}>Start a Workout</Text>
            </TouchableOpacity>
          </View>
        ) : (
          dateGroups.map(([date, workouts]) => (
            <View key={date} style={styles.dateGroup}>
              <Text style={[styles.dateHeader, { color: colors.accent }]}>{formatDate(workouts[0].date)}</Text>
              {workouts.map((workout) => (
                <View key={workout.id} style={[styles.workoutCard, { backgroundColor: colors.surface }]}>
                  <View style={styles.workoutHeader}>
                    <View
                      style={[
                        styles.workoutTypeIcon,
                        { backgroundColor: WORKOUT_TYPE_COLORS[workout.workoutType] },
                      ]}
                    >
                      <Ionicons
                        name={WORKOUT_TYPE_ICONS[workout.workoutType]}
                        size={20}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.workoutInfo}>
                      <Text style={[styles.workoutType, { color: colors.text }]}>
                        {workout.workoutType.charAt(0).toUpperCase() +
                          workout.workoutType.slice(1)}{' '}
                        Workout
                      </Text>
                      <View style={styles.workoutMeta}>
                        <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                        <Text style={[styles.workoutMetaText, { color: colors.textMuted }]}>
                          {workout.duration} min
                        </Text>
                        <Text style={[styles.workoutMetaDot, { color: colors.textMuted }]}>-</Text>
                        <Text style={[styles.workoutMetaText, { color: colors.textMuted }]}>
                          {formatTime(workout.date)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.musclesList}>
                    {workout.muscleGroups.slice(0, 5).map((mg) => (
                      <View key={mg} style={[styles.muscleChip, { backgroundColor: colors.surfaceLight }]}>
                        <Text style={[styles.muscleChipText, { color: colors.textSecondary }]}>
                          {MUSCLE_GROUP_DISPLAY[mg]?.name || mg}
                        </Text>
                      </View>
                    ))}
                    {workout.muscleGroups.length > 5 && (
                      <View style={[styles.muscleChip, { backgroundColor: colors.surfaceLight }]}>
                        <Text style={[styles.muscleChipText, { color: colors.textSecondary }]}>
                          +{workout.muscleGroups.length - 5}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                    <View style={styles.exerciseCount}>
                      <Ionicons name="list-outline" size={14} color={colors.textMuted} />
                      <Text style={[styles.exerciseCountText, { color: colors.textMuted }]}>
                        {workout.exercises.length} exercises
                      </Text>
                    </View>

                    {/* Share Button */}
                    <TouchableOpacity
                      style={[styles.shareBtn, { borderColor: colors.accent }]}
                      onPress={() => setShareWorkout(workout)}
                    >
                      <Ionicons name="share-social-outline" size={16} color={colors.accent} />
                      <Text style={[styles.shareBtnText, { color: colors.accent }]}>Share</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ))
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Share Modal */}
      {shareWorkout && (
        <ShareWorkoutModal
          visible={!!shareWorkout}
          onClose={() => setShareWorkout(null)}
          workout={null}
          exercises={shareWorkout.exercises}
          muscleGroups={shareWorkout.muscleGroups}
          workoutType={shareWorkout.workoutType}
          duration={shareWorkout.duration}
          intensity="intermediate"
        />
      )}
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
  clearButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  startButton: {
    marginTop: 24,
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  startButtonText: {
    color: '#121212',
    fontWeight: 'bold',
    fontSize: 16,
  },
  dateGroup: {
    marginBottom: 24,
  },
  dateHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4ECDC4',
    marginBottom: 12,
  },
  workoutCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  workoutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  workoutTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  workoutMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  workoutMetaText: {
    color: '#666',
    fontSize: 12,
    marginLeft: 4,
  },
  workoutMetaDot: {
    color: '#666',
    marginHorizontal: 6,
  },
  musclesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  muscleChip: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  muscleChipText: {
    color: '#CCCCCC',
    fontSize: 11,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  exerciseCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exerciseCountText: {
    color: '#666',
    fontSize: 12,
    marginLeft: 6,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2A2A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4ECDC4',
    gap: 6,
  },
  shareBtnText: {
    color: '#4ECDC4',
    fontSize: 13,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 40,
  },
});
