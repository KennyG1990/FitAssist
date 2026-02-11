import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWeeklyPlanStore } from '../store/weeklyPlanStore';

const WORKOUT_TYPE_COLORS: Record<string, string> = {
  hiit: '#FF6B6B',
  cardio: '#4ECDC4',
  power: '#FFE66D',
  strength: '#95E1D3',
  mobility: '#DDA0DD',
  interval: '#9B59B6',
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TodaysWorkoutCard() {
  const { getTodayWorkout, getTodayDayIndex, isCurrentWeek } = useWeeklyPlanStore();
  
  // Only show if there's a current week plan
  if (!isCurrentWeek()) return null;
  
  const todayWorkout = getTodayWorkout();
  const todayIndex = getTodayDayIndex();
  const todayName = DAY_NAMES[todayIndex];
  
  if (!todayWorkout) return null;
  
  // If it's a rest day
  if (todayWorkout.isRestDay) {
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <Ionicons name="calendar-outline" size={24} color="#FFE66D" />
          <Text style={styles.title}>Today&apos;s Schedule</Text>
        </View>
        <View style={styles.restDayContent}>
          <Ionicons name="bed" size={48} color="#FFE66D" />
          <Text style={styles.restDayTitle}>{todayName} - Rest Day</Text>
          <Text style={styles.restDayText}>
            Take it easy today! Recovery is just as important as training. 💤
          </Text>
        </View>
      </View>
    );
  }
  
  // If it's a workout day
  const typeColor = WORKOUT_TYPE_COLORS[todayWorkout.workoutType] || '#4ECDC4';
  
  const handleStart = () => {
    // Load workout and navigate
    const { useWorkoutStore } = require('../store/workoutStore');
    useWorkoutStore.setState({
      selectedMuscleGroups: todayWorkout.muscleGroups,
      selectedWorkoutType: todayWorkout.workoutType,
      selectedIntensity: todayWorkout.intensity,
      selectedDuration: todayWorkout.duration
    });
    
    const { generateWorkout } = useWorkoutStore.getState();
    generateWorkout();
    
    setTimeout(() => {
      router.push('/workout-preview');
    }, 100);
  };
  
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="calendar-outline" size={24} color="#4ECDC4" />
        <Text style={styles.title}>Today&apos;s Workout</Text>
      </View>
      
      <View style={styles.workoutContent}>
        <View style={styles.workoutInfo}>
          <View style={[styles.typeBadge, { backgroundColor: typeColor }]}>
            <Text style={styles.typeText}>{todayWorkout.workoutType.toUpperCase()}</Text>
          </View>
          <Text style={styles.dayName}>{todayName}</Text>
        </View>
        
        <View style={styles.details}>
          <View style={styles.detailItem}>
            <Ionicons name="time-outline" size={18} color="#666" />
            <Text style={styles.detailText}>{todayWorkout.duration} min</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="fitness-outline" size={18} color="#666" />
            <Text style={styles.detailText}>{todayWorkout.intensity}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="barbell-outline" size={18} color="#666" />
            <Text style={styles.detailText}>{todayWorkout.muscleGroups.length} muscles</Text>
          </View>
        </View>
        
        <TouchableOpacity style={styles.startButton} onPress={handleStart}>
          <Ionicons name="play-circle" size={24} color="#FFFFFF" />
          <Text style={styles.startText}>Start Workout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  restDayContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  restDayTitle: {
    color: '#FFE66D',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
  },
  restDayText: {
    color: '#CCCCCC',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  workoutContent: {
    gap: 12,
  },
  workoutInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  typeText: {
    color: '#121212',
    fontSize: 12,
    fontWeight: 'bold',
  },
  dayName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  details: {
    flexDirection: 'row',
    gap: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    color: '#CCCCCC',
    fontSize: 13,
  },
  startButton: {
    backgroundColor: '#FF6B6B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    marginTop: 8,
    gap: 8,
  },
  startText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
