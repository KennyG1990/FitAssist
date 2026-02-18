import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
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
    if (upperDays < 0 && coreDays < 0 && lowerDays < 0) return 'All muscle groups ready — pick anything!';
    return 'All recovered — go all out!';
  }
  const ready: string[] = [];
  if (upperDays < 0 || upperDays >= 2) ready.push('upper body');
  if (coreDays < 0 || coreDays >= 2) ready.push('core');
  if (lowerDays < 0 || lowerDays >= 2) ready.push('legs');
  if (ready.length > 0) return `Try ${ready.join(' or ')} today`;
  return 'Consider a rest day or light mobility';
}

// Character images — keyed by gender + view
// Use explicit URI with hash for web to bypass caching
import { Platform } from 'react-native';

const ASSET_BASE = '/assets/assets/images';
const getImageSource = (filename: string) => {
  if (Platform.OS === 'web') {
    return { uri: `${ASSET_BASE}/${filename}` };
  }
  // For native, use require
  if (filename === 'body_female_front.png') return require('../../assets/images/body_female_front.png');
  if (filename === 'body_female_back.png') return require('../../assets/images/body_female_back.png');
  return require('../../assets/images/body_female_front.png');
};

const CHAR_IMAGES = {
  female: {
    front: getImageSource('body_female_front.png'),
    back: getImageSource('body_female_back.png'),
  },
  male: {
    front: getImageSource('body_female_front.png'),
    back: getImageSource('body_female_back.png'),
  },
};

export default function BodyMap({ muscleRecovery: _muscleRecovery }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const { profile } = useProfileStore();
  const gender = profile?.gender === 'female' ? 'female' : 'male';
  const charImage = CHAR_IMAGES[gender][view];

  return (
    <View style={styles.container}>
      {/* Character image — switches between front/back */}
      <View style={styles.mapWrapper}>
        <Image
          source={charImage}
          style={styles.bodyImage}
          contentFit="contain"
          transition={300}
          onError={(e) => console.error('[BodyMap] Image error:', e)}
          onLoad={() => console.log('[BodyMap] Image loaded OK')}
        />
      </View>

      {/* Front / Back toggle */}
      <TouchableOpacity
        style={styles.toggleButton}
        onPress={() => setView(v => (v === 'front' ? 'back' : 'front'))}
        activeOpacity={0.7}
      >
        <Ionicons name="repeat" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
        <Text style={styles.toggleText}>
          {view === 'front' ? 'VIEW BACK' : 'VIEW FRONT'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  mapWrapper: {
    width: 320,
    height: 320,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bodyImage: {
    width: 320,
    height: 320,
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
    marginTop: 10,
  },
  toggleText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
