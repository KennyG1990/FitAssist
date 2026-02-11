import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWorkoutStore } from '../store/workoutStore';
import { getMuscleGroupsByBodyPart, MuscleGroup } from '../data/exerciseDatabase';

export default function BodyPartQuickSelect() {
  const { setSelectedMuscleGroups, getRecentMuscleGroups } = useWorkoutStore();
  const recentMuscles = getRecentMuscleGroups();

  const handleSelectBodyPart = (bodyPart: string) => {
    const allMuscles = getMuscleGroupsByBodyPart(bodyPart);
    
    // Sort muscles: prioritize those NOT in recentMuscles
    // This gives a "smart" selection that respects recovery
    const sortedMuscles = [...allMuscles].sort((a, b) => {
      const aRecent = recentMuscles.includes(a);
      const bRecent = recentMuscles.includes(b);
      if (aRecent && !bRecent) return 1;
      if (!aRecent && bRecent) return -1;
      return 0;
    });

    // Select the top 4-5 muscles for a focused workout
    // If it's a small group (like Core), take all. If large (Upper Body), take subset.
    const selectionCount = bodyPart === 'Core' ? allMuscles.length : 5;
    const selection = sortedMuscles.slice(0, selectionCount);

    setSelectedMuscleGroups(selection);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.card} 
        onPress={() => handleSelectBodyPart('Upper Body')}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="body-outline" size={28} color="#4ECDC4" />
        </View>
        <Text style={styles.label}>Upper Body</Text>
        <Text style={styles.subLabel}>Chest, Back, Arms</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.card} 
        onPress={() => handleSelectBodyPart('Lower Body')}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="walk-outline" size={28} color="#FFE66D" />
        </View>
        <Text style={styles.label}>Lower Body</Text>
        <Text style={styles.subLabel}>Legs, Glutes</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.card} 
        onPress={() => handleSelectBodyPart('Core')}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="fitness-outline" size={28} color="#95E1D3" />
        </View>
        <Text style={styles.label}>Core</Text>
        <Text style={styles.subLabel}>Abs, Obliques</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 20,
  },
  card: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2D2D2D',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
    textAlign: 'center',
  },
  subLabel: {
    color: '#666',
    fontSize: 10,
    textAlign: 'center',
  },
});
