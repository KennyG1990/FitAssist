import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useWeeklyPlanStore } from '../src/store/weeklyPlanStore';
import {
  Exercise,
  EXERCISES,
  MUSCLE_GROUP_DISPLAY,
} from '../src/data/exerciseDatabase';
import ExerciseCard from '../src/components/ExerciseCard';

const FULL_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function DayExercises() {
  const params = useLocalSearchParams();
  const dayIndex = parseInt(params.day as string) || 0;

  const { currentPlan, setDayExercises, updateDayPlan } = useWeeklyPlanStore();

  const [showSwapModal, setShowSwapModal] = useState(false);
  const [selectedExerciseIndex, setSelectedExerciseIndex] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const day = currentPlan ? currentPlan.days[dayIndex] : null;
  const exercises = day ? day.exercises : [];

  // Get all available exercises for adding
  const availableExercises = useMemo(() => {
    if (!day) return [];
    const existingIds = new Set(exercises.map((e) => e.id));
    return EXERCISES.filter(
      (ex) =>
        !existingIds.has(ex.id) &&
        ex.category === 'main' &&
        ex.workoutTypes.includes(day.workoutType) &&
        ex.muscleGroups.some((mg) => day.muscleGroups.includes(mg))
    ).slice(0, 20);
  }, [exercises, day]);

  if (!currentPlan || !day) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No plan loaded</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Get alternative exercises for swapping
  const getAlternativeExercises = (exercise: Exercise): Exercise[] => {
    return EXERCISES.filter(
      (ex) =>
        ex.category === exercise.category &&
        ex.id !== exercise.id &&
        ex.muscleGroups.some((mg) => exercise.muscleGroups.includes(mg)) &&
        ex.intensity.some((i) => exercise.intensity.includes(i))
    ).slice(0, 10);
  };

  const handleSwapExercise = (newExercise: Exercise) => {
    if (selectedExerciseIndex === null) return;

    const newExercises = [...exercises];
    newExercises[selectedExerciseIndex] = newExercise;
    setDayExercises(dayIndex, newExercises);
    setShowSwapModal(false);
    setSelectedExerciseIndex(null);
  };

  const handleRemoveExercise = (index: number) => {
    Alert.alert('Remove Exercise', 'Are you sure you want to remove this exercise?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const newExercises = exercises.filter((_, i) => i !== index);
          setDayExercises(dayIndex, newExercises);
        },
      },
    ]);
  };

  const handleAddExercise = (exercise: Exercise) => {
    const newExercises = [...exercises, exercise];
    setDayExercises(dayIndex, newExercises);
    setShowAddModal(false);
  };

  const handleReorderExercises = (fromIndex: number, direction: 'up' | 'down') => {
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= exercises.length) return;

    const newExercises = [...exercises];
    [newExercises[fromIndex], newExercises[toIndex]] = [newExercises[toIndex], newExercises[fromIndex]];
    setDayExercises(dayIndex, newExercises);
  };

  const selectedExercise = selectedExerciseIndex !== null ? exercises[selectedExerciseIndex] : null;
  const alternatives = selectedExercise ? getAlternativeExercises(selectedExercise) : [];

  // Group exercises by category
  const warmupExercises = exercises.filter((e) => e.category === 'warmup');
  const mainExercises = exercises.filter((e) => e.category === 'main');
  const cooldownExercises = exercises.filter((e) => e.category === 'cooldown');

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>{FULL_DAY_NAMES[dayIndex]}</Text>
            <Text style={styles.headerSubtitle}>
              {day.workoutType.toUpperCase()} • {exercises.length} exercises
            </Text>
          </View>
          <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addButton}>
            <Ionicons name="add" size={24} color="#4ECDC4" />
          </TouchableOpacity>
        </View>

        {/* Muscle Groups */}
        <View style={styles.muscleSection}>
          <Text style={styles.sectionLabel}>Target Muscles</Text>
          <View style={styles.muscleChips}>
            {day.muscleGroups.map((mg) => (
              <View key={mg} style={styles.muscleChip}>
                <Text style={styles.muscleChipText}>
                  {MUSCLE_GROUP_DISPLAY[mg].name}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Warmup Section */}
        {warmupExercises.length > 0 && (
          <View style={styles.exerciseSection}>
            <View style={styles.sectionHeader}>
              <View style={[styles.phaseBadge, { backgroundColor: '#FF9F43' }]}>
                <Ionicons name="flame" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.sectionTitle}>Warm Up ({warmupExercises.length})</Text>
            </View>
            {warmupExercises.map((exercise, idx) => {
              const globalIndex = exercises.findIndex((e) => e.id === exercise.id);
              return (
                <View key={exercise.id} style={styles.exerciseItem}>
                  <ExerciseCard exercise={exercise} index={idx} showDetails={false} />
                  <View style={styles.exerciseActions}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => {
                        setSelectedExerciseIndex(globalIndex);
                        setShowSwapModal(true);
                      }}
                    >
                      <Ionicons name="swap-horizontal" size={18} color="#4ECDC4" />
                      <Text style={styles.actionText}>Swap</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleRemoveExercise(globalIndex)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Main Workout Section */}
        {mainExercises.length > 0 && (
          <View style={styles.exerciseSection}>
            <View style={styles.sectionHeader}>
              <View style={[styles.phaseBadge, { backgroundColor: '#4ECDC4' }]}>
                <Ionicons name="barbell" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.sectionTitle}>Main Workout ({mainExercises.length})</Text>
            </View>
            {mainExercises.map((exercise, idx) => {
              const globalIndex = exercises.findIndex((e) => e.id === exercise.id);
              return (
                <View key={exercise.id} style={styles.exerciseItem}>
                  <ExerciseCard exercise={exercise} index={idx} showDetails={true} />
                  <View style={styles.exerciseActions}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleReorderExercises(globalIndex, 'up')}
                      disabled={globalIndex === 0}
                    >
                      <Ionicons name="arrow-up" size={18} color={globalIndex === 0 ? '#666' : '#FFFFFF'} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleReorderExercises(globalIndex, 'down')}
                      disabled={globalIndex === exercises.length - 1}
                    >
                      <Ionicons name="arrow-down" size={18} color={globalIndex === exercises.length - 1 ? '#666' : '#FFFFFF'} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => {
                        setSelectedExerciseIndex(globalIndex);
                        setShowSwapModal(true);
                      }}
                    >
                      <Ionicons name="swap-horizontal" size={18} color="#4ECDC4" />
                      <Text style={styles.actionText}>Swap</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleRemoveExercise(globalIndex)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Cooldown Section */}
        {cooldownExercises.length > 0 && (
          <View style={styles.exerciseSection}>
            <View style={styles.sectionHeader}>
              <View style={[styles.phaseBadge, { backgroundColor: '#5DADE2' }]}>
                <Ionicons name="snow" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.sectionTitle}>Cool Down ({cooldownExercises.length})</Text>
            </View>
            {cooldownExercises.map((exercise, idx) => {
              const globalIndex = exercises.findIndex((e) => e.id === exercise.id);
              return (
                <View key={exercise.id} style={styles.exerciseItem}>
                  <ExerciseCard exercise={exercise} index={idx} showDetails={false} />
                  <View style={styles.exerciseActions}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => {
                        setSelectedExerciseIndex(globalIndex);
                        setShowSwapModal(true);
                      }}
                    >
                      <Ionicons name="swap-horizontal" size={18} color="#4ECDC4" />
                      <Text style={styles.actionText}>Swap</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleRemoveExercise(globalIndex)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Swap Exercise Modal */}
      <Modal visible={showSwapModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Swap Exercise</Text>
              <TouchableOpacity onPress={() => setShowSwapModal(false)}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {selectedExercise && (
              <View style={styles.currentExercise}>
                <Text style={styles.currentLabel}>Current:</Text>
                <Text style={styles.currentName}>{selectedExercise.name}</Text>
              </View>
            )}

            <Text style={styles.alternativesLabel}>Select Alternative:</Text>
            <ScrollView style={styles.alternativesList}>
              {alternatives.length === 0 ? (
                <Text style={styles.noAlternatives}>No alternatives found</Text>
              ) : (
                alternatives.map((alt) => (
                  <TouchableOpacity
                    key={alt.id}
                    style={styles.alternativeItem}
                    onPress={() => handleSwapExercise(alt)}
                  >
                    <Text style={styles.alternativeName}>{alt.name}</Text>
                    <View style={styles.alternativeMuscles}>
                      {alt.muscleGroups.slice(0, 2).map((mg) => (
                        <Text key={mg} style={styles.alternativeMuscle}>
                          {MUSCLE_GROUP_DISPLAY[mg].name}
                        </Text>
                      ))}
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Exercise Modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Exercise</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.alternativesList}>
              {availableExercises.length === 0 ? (
                <Text style={styles.noAlternatives}>No exercises available</Text>
              ) : (
                availableExercises.map((ex) => (
                  <TouchableOpacity
                    key={ex.id}
                    style={styles.alternativeItem}
                    onPress={() => handleAddExercise(ex)}
                  >
                    <Text style={styles.alternativeName}>{ex.name}</Text>
                    <View style={styles.alternativeMuscles}>
                      {ex.muscleGroups.slice(0, 2).map((mg) => (
                        <Text key={mg} style={styles.alternativeMuscle}>
                          {MUSCLE_GROUP_DISPLAY[mg].name}
                        </Text>
                      ))}
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
  },
  backBtn: {
    marginTop: 16,
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#121212',
    fontWeight: 'bold',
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
  headerSubtitle: {
    color: '#666',
    fontSize: 12,
    marginTop: 2,
  },
  addButton: {
    padding: 8,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
  },
  muscleSection: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  sectionLabel: {
    color: '#95A5A6',
    fontSize: 12,
    marginBottom: 10,
  },
  muscleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  muscleChip: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  muscleChipText: {
    color: '#121212',
    fontSize: 12,
    fontWeight: '600',
  },
  exerciseSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  phaseBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  exerciseItem: {
    marginBottom: 12,
  },
  exerciseActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  actionText: {
    color: '#CCCCCC',
    fontSize: 12,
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
    maxHeight: '70%',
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
  currentExercise: {
    backgroundColor: '#2D2D2D',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  currentLabel: {
    color: '#666',
    fontSize: 12,
    marginBottom: 4,
  },
  currentName: {
    color: '#4ECDC4',
    fontSize: 16,
    fontWeight: '600',
  },
  alternativesLabel: {
    color: '#95A5A6',
    fontSize: 13,
    marginBottom: 12,
  },
  alternativesList: {
    maxHeight: 300,
  },
  noAlternatives: {
    color: '#666',
    textAlign: 'center',
    paddingVertical: 20,
  },
  alternativeItem: {
    backgroundColor: '#2D2D2D',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  alternativeName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  alternativeMuscles: {
    flexDirection: 'row',
    gap: 8,
  },
  alternativeMuscle: {
    color: '#666',
    fontSize: 12,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
});
