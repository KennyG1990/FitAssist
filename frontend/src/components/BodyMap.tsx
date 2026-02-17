import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, Ellipse, Circle, Rect } from 'react-native-svg';
import { MuscleGroup } from '../data/exerciseDatabase';

interface MuscleRecovery {
  muscleGroup: MuscleGroup;
  daysSinceWorked: number; // -1 = never
  status: 'fresh' | 'recovered' | 'moderate' | 'heavy';
  color: string;
}

interface BodyMapProps {
  muscleRecovery: Record<string, MuscleRecovery>;
  onPressMuscleGroup?: (group: string) => void;
}

// Recovery color coding
function getRecoveryColor(daysSince: number): string {
  if (daysSince < 0) return '#2D2D2D';  // Never worked - dark
  if (daysSince === 0) return '#FF4444'; // Today - red (needs recovery)
  if (daysSince === 1) return '#FF8C00'; // Yesterday - orange
  if (daysSince === 2) return '#FFD700'; // 2 days - yellow
  return '#4ECDC4';                       // 3+ days - green (recovered)
}

function getRecoveryLabel(daysSince: number): string {
  if (daysSince < 0) return 'Not trained';
  if (daysSince === 0) return 'Trained today';
  if (daysSince === 1) return 'Recovering';
  if (daysSince === 2) return 'Almost ready';
  return 'Recovered';
}

export function getRecoveryStatus(daysSince: number): 'fresh' | 'recovered' | 'moderate' | 'heavy' {
  if (daysSince < 0) return 'fresh';
  if (daysSince === 0) return 'heavy';
  if (daysSince <= 2) return 'moderate';
  return 'recovered';
}

export function getRecoveryAdvice(upperDays: number, coreDays: number, lowerDays: number): string {
  const suggestions: string[] = [];
  
  if (upperDays >= 0 && upperDays <= 1) suggestions.push('Upper body needs rest');
  if (coreDays >= 0 && coreDays <= 1) suggestions.push('Core needs rest');
  if (lowerDays >= 0 && lowerDays <= 1) suggestions.push('Legs need rest');
  
  if (suggestions.length === 0) {
    if (upperDays < 0 && coreDays < 0 && lowerDays < 0) return 'All muscle groups ready — pick anything!';
    return 'All recovered — go all out! 💪';
  }
  
  // Recommend what IS ready
  const ready: string[] = [];
  if (upperDays < 0 || upperDays >= 2) ready.push('upper body');
  if (coreDays < 0 || coreDays >= 2) ready.push('core');
  if (lowerDays < 0 || lowerDays >= 2) ready.push('legs');
  
  if (ready.length > 0) {
    return `Try ${ready.join(' or ')} today`;
  }
  return 'Consider a rest day or light mobility';
}

export default function BodyMap({ muscleRecovery }: BodyMapProps) {
  // Aggregate recovery by body region
  const getRegionColor = (groups: string[]): string => {
    let minDays = -1;
    for (const g of groups) {
      const rec = muscleRecovery[g];
      if (rec && rec.daysSinceWorked >= 0) {
        if (minDays < 0 || rec.daysSinceWorked < minDays) {
          minDays = rec.daysSinceWorked;
        }
      }
    }
    return getRecoveryColor(minDays);
  };

  const upperColor = getRegionColor(['chest', 'upper_back', 'lats', 'front_delts', 'side_delts', 'rear_delts', 'shoulders', 'serratus']);
  const armsColor = getRegionColor(['biceps', 'triceps', 'forearms']);
  const coreColor = getRegionColor(['abs', 'obliques', 'lower_back', 'deep_core']);
  const legsColor = getRegionColor(['quads', 'hamstrings', 'glutes', 'calves', 'hip_flexors', 'adductors', 'abductors', 'shins']);

  return (
    <View style={styles.container}>
      <Svg width={160} height={220} viewBox="0 0 160 220">
        {/* Head */}
        <Circle cx="80" cy="22" r="18" fill="#555" stroke="#777" strokeWidth="1" />
        
        {/* Neck */}
        <Rect x="73" y="38" width="14" height="12" fill="#555" />
        
        {/* Torso / Upper body */}
        <Path
          d="M50 50 L110 50 L115 70 L112 110 L100 115 L60 115 L48 110 L45 70 Z"
          fill={upperColor}
          stroke="#444"
          strokeWidth="1"
          opacity={0.9}
        />
        
        {/* Core overlay */}
        <Rect x="60" y="90" width="40" height="28" rx="4" fill={coreColor} stroke="#444" strokeWidth="1" opacity={0.85} />
        
        {/* Left Arm */}
        <Path
          d="M50 50 L38 55 L25 80 L20 115 L30 117 L38 85 L45 70"
          fill={armsColor}
          stroke="#444"
          strokeWidth="1"
          opacity={0.9}
        />
        
        {/* Right Arm */}
        <Path
          d="M110 50 L122 55 L135 80 L140 115 L130 117 L122 85 L115 70"
          fill={armsColor}
          stroke="#444"
          strokeWidth="1"
          opacity={0.9}
        />
        
        {/* Left Leg */}
        <Path
          d="M60 115 L55 155 L50 200 L60 202 L68 160 L75 118"
          fill={legsColor}
          stroke="#444"
          strokeWidth="1"
          opacity={0.9}
        />
        
        {/* Right Leg */}
        <Path
          d="M100 115 L105 155 L110 200 L100 202 L92 160 L85 118"
          fill={legsColor}
          stroke="#444"
          strokeWidth="1"
          opacity={0.9}
        />
        
        {/* Hands */}
        <Ellipse cx="18" cy="120" rx="6" ry="7" fill={armsColor} opacity={0.7} />
        <Ellipse cx="142" cy="120" rx="6" ry="7" fill={armsColor} opacity={0.7} />
        
        {/* Feet */}
        <Ellipse cx="55" cy="208" rx="10" ry="5" fill={legsColor} opacity={0.7} />
        <Ellipse cx="105" cy="208" rx="10" ry="5" fill={legsColor} opacity={0.7} />
      </Svg>
      
      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#2D2D2D', borderWidth: 1, borderColor: '#555' }]} />
          <Text style={styles.legendText}>Fresh</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#4ECDC4' }]} />
          <Text style={styles.legendText}>Ready</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#FFD700' }]} />
          <Text style={styles.legendText}>Moderate</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#FF4444' }]} />
          <Text style={styles.legendText}>Rest</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  legend: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: '#999',
    fontSize: 10,
  },
});
