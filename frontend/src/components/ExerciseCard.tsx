import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Exercise, MUSCLE_GROUP_DISPLAY } from '../data/exerciseDatabase';
import StickFigure, { getPoseForExercise } from './StickFigure';

interface ExerciseCardProps {
  exercise: Exercise;
  index: number;
  isActive?: boolean;
  showDetails?: boolean;
}

const { width } = Dimensions.get('window');

// Exercise icon mapping based on muscle group or exercise type
// Fallback for when stick figures aren't enough or for non-pose exercises
const getExerciseIcon = (exercise: Exercise): keyof typeof Ionicons.glyphMap => {
  const primaryMuscle = exercise.muscleGroups[0];
  
  // Specific exercise icons
  if (exercise.name.toLowerCase().includes('plank')) return 'body-outline';
  if (exercise.name.toLowerCase().includes('squat')) return 'fitness-outline';
  if (exercise.name.toLowerCase().includes('lunge')) return 'walk-outline';
  if (exercise.name.toLowerCase().includes('jump')) return 'arrow-up-outline';
  if (exercise.name.toLowerCase().includes('push')) return 'hand-left-outline';
  if (exercise.name.toLowerCase().includes('stretch')) return 'expand-outline';
  if (exercise.name.toLowerCase().includes('curl')) return 'barbell-outline';
  if (exercise.name.toLowerCase().includes('raise')) return 'trending-up-outline';
  if (exercise.name.toLowerCase().includes('rotation')) return 'sync-outline';
  if (exercise.name.toLowerCase().includes('bridge')) return 'analytics-outline';
  
  // Muscle group based icons
  switch (primaryMuscle) {
    case 'chest':
    case 'upper_back':
    case 'lats':
      return 'body-outline';
    case 'biceps':
    case 'triceps':
    case 'forearms':
      return 'barbell-outline';
    case 'front_delts':
    case 'side_delts':
    case 'rear_delts':
      return 'accessibility-outline';
    case 'abs':
    case 'obliques':
    case 'transverse_abdominis':
    case 'lower_back':
      return 'body-outline';
    case 'quads':
    case 'hamstrings':
    case 'glutes':
      return 'fitness-outline';
    case 'calves':
    case 'hip_flexors':
    case 'adductors':
    case 'abductors':
      return 'walk-outline';
    default:
      return 'fitness-outline';
  }
};

export default function ExerciseCard({ exercise, index, isActive = false, showDetails = true }: ExerciseCardProps) {
  const icon = getExerciseIcon(exercise);
  const poseName = getPoseForExercise(exercise.name);
  
  return (
    <View style={[styles.card, isActive && styles.activeCard]}>
      <View style={styles.header}>
        <View style={styles.numberBadge}>
          <Text style={styles.numberText}>{index + 1}</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.exerciseName}>{exercise.name}</Text>
          <View style={styles.muscleTagsContainer}>
            {exercise.muscleGroups.slice(0, 3).map((mg) => (
              <View key={mg} style={styles.muscleTag}>
                <Text style={styles.muscleTagText}>
                  {MUSCLE_GROUP_DISPLAY[mg]?.name || mg}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Exercise Illustration - Stick Figure */}
      <View style={styles.illustrationContainer}>
        <View style={styles.stickFigureWrapper}>
          <StickFigure poseName={poseName} size={120} color="#4ECDC4" />
        </View>
        <Text style={styles.imageDescription}>{exercise.imageDescription}</Text>
      </View>

      {showDetails && (
        <>
          {/* Duration/Reps */}
          <View style={styles.durationContainer}>
            <Ionicons name="time-outline" size={20} color="#FFE66D" />
            <Text style={styles.durationText}>
              {exercise.duration ? `${exercise.duration} seconds` : exercise.reps}
            </Text>
          </View>

          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>Instructions:</Text>
            {exercise.instructions.map((instruction, idx) => (
              <View key={idx} style={styles.instructionItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.instructionText}>{instruction}</Text>
              </View>
            ))}
          </View>

          {/* Equipment if needed */}
          {exercise.equipment && (
            <View style={styles.equipmentContainer}>
              <Ionicons name="construct-outline" size={16} color="#95A5A6" />
              <Text style={styles.equipmentText}>{exercise.equipment}</Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  activeCard: {
    borderColor: '#4ECDC4',
    borderWidth: 2,
    backgroundColor: '#1A2A2A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  numberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4ECDC4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  numberText: {
    color: '#121212',
    fontWeight: 'bold',
    fontSize: 16,
  },
  titleContainer: {
    flex: 1,
  },
  exerciseName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  muscleTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  muscleTag: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  muscleTagText: {
    color: '#95A5A6',
    fontSize: 11,
  },
  illustrationContainer: {
    alignItems: 'center',
    marginVertical: 16,
    paddingVertical: 16,
    backgroundColor: '#252525',
    borderRadius: 12,
  },
  stickFigureWrapper: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: '#1A2A2A',
    borderRadius: 70,
    borderWidth: 2,
    borderColor: '#4ECDC4',
  },
  iconCircle: { // Legacy fallback style
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1A2A2A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#4ECDC4',
  },
  imageDescription: {
    color: '#95A5A6',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 16,
    fontStyle: 'italic',
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  durationText: {
    color: '#FFE66D',
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '600',
  },
  instructionsContainer: {
    marginTop: 4,
  },
  instructionsTitle: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4ECDC4',
    marginRight: 10,
    marginTop: 6,
  },
  instructionText: {
    color: '#CCCCCC',
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  equipmentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  equipmentText: {
    color: '#95A5A6',
    marginLeft: 8,
    fontSize: 13,
  },
});
