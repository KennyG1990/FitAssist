import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform } from 'react-native';
import { MuscleGroup } from '../data/exerciseDatabase';
import { Ionicons } from '@expo/vector-icons';
import { useProfileStore } from '../store/profileStore';

interface MuscleRecovery {
  muscleGroup: MuscleGroup;
  daysSinceWorked: number;
  status: 'fresh' | 'recovered' | 'moderate' | 'heavy';
  color: string;
}

interface BodyMapProps {
  muscleRecovery: Record<string, MuscleRecovery>;
}

export function getRecoveryStatus(daysSinceWorked: number): 'fresh' | 'recovered' | 'moderate' | 'heavy' {
  if (daysSinceWorked < 0) return 'fresh';
  if (daysSinceWorked === 0) return 'heavy';
  if (daysSinceWorked <= 2) return 'moderate';
  return 'recovered';
}

export function getRecoveryAdvice(upperDays: number, coreDays: number, lowerDays: number): string {
  const suggestions: string[] = [];
  if (upperDays >= 0 && upperDays <= 1) suggestions.push('Upper body needs rest');
  if (coreDays >= 0 && coreDays <= 1) suggestions.push('Core needs rest');
  if (lowerDays >= 0 && lowerDays <= 1) suggestions.push('Legs need rest');
  if (suggestions.length === 0) {
    if (upperDays < 0 && coreDays < 0 && lowerDays < 0) return 'All muscle groups ready \u2014 pick anything!';
    return 'All recovered \u2014 go all out!';
  }
  const ready: string[] = [];
  if (upperDays < 0 || upperDays >= 2) ready.push('upper body');
  if (coreDays < 0 || coreDays >= 2) ready.push('core');
  if (lowerDays < 0 || lowerDays >= 2) ready.push('legs');
  if (ready.length > 0) return `Try ${ready.join(' or ')} today`;
  return 'Consider a rest day or light mobility';
}

// Image URIs
const FEMALE_FRONT_URI = '/assets/assets/images/body_female_front.png';
const FEMALE_BACK_URI = '/assets/assets/images/body_female_back.png';

const FEMALE_FRONT_REQUIRE = require('../../assets/images/body_female_front.png');
const FEMALE_BACK_REQUIRE = require('../../assets/images/body_female_back.png');

const MAP_SIZE = 280;

export default function BodyMap({ muscleRecovery: _muscleRecovery }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const { profile } = useProfileStore();
  const isFront = view === 'front';

  // On web, use <img> directly to avoid React Native Web Image quirks
  const renderBodyImage = () => {
    if (Platform.OS === 'web') {
      const uri = isFront ? FEMALE_FRONT_URI : FEMALE_BACK_URI;
      return (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <img
          src={uri}
          style={{
            width: MAP_SIZE,
            height: MAP_SIZE,
            objectFit: 'contain',
            display: 'block',
          } as any}
          alt="Body map"
        />
      );
    }
    return (
      <Image
        source={isFront ? FEMALE_FRONT_REQUIRE : FEMALE_BACK_REQUIRE}
        style={{ width: MAP_SIZE, height: MAP_SIZE }}
        resizeMode="contain"
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.mapWrapper}>
        {renderBodyImage()}
      </View>

      <TouchableOpacity
        style={styles.toggleButton}
        onPress={() => setView(v => (v === 'front' ? 'back' : 'front'))}
        activeOpacity={0.7}
      >
        <Ionicons name="repeat" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
        <Text style={styles.toggleText}>
          {isFront ? 'VIEW BACK' : 'VIEW FRONT'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 0, 0, 0.5)', // DEBUG
  },
  mapWrapper: {
    width: MAP_SIZE,
    height: MAP_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,0,0,0.3)', // DEBUG: remove after confirming position
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#555',
    marginTop: 12,
  },
  toggleText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
