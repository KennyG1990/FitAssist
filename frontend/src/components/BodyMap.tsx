import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Ellipse, Circle, G } from 'react-native-svg';
import { MuscleGroup } from '../data/exerciseDatabase';

interface MuscleRecovery {
  muscleGroup: MuscleGroup;
  daysSinceWorked: number;
  status: 'fresh' | 'recovered' | 'moderate' | 'heavy';
  color: string;
}

interface BodyMapProps {
  muscleRecovery: Record<string, MuscleRecovery>;
}

function getRecoveryColor(daysSince: number): string {
  if (daysSince < 0) return '#2D2D2D';
  if (daysSince === 0) return '#FF4444';
  if (daysSince === 1) return '#FF8C00';
  if (daysSince === 2) return '#FFD700';
  return '#4ECDC4';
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
  const ready: string[] = [];
  if (upperDays < 0 || upperDays >= 2) ready.push('upper body');
  if (coreDays < 0 || coreDays >= 2) ready.push('core');
  if (lowerDays < 0 || lowerDays >= 2) ready.push('legs');
  if (ready.length > 0) return `Try ${ready.join(' or ')} today`;
  return 'Consider a rest day or light mobility';
}

export default function BodyMap({ muscleRecovery }: BodyMapProps) {
  const getRegionColor = (groups: string[]): string => {
    let minDays = -1;
    for (const g of groups) {
      const rec = muscleRecovery[g];
      if (rec && rec.daysSinceWorked >= 0) {
        if (minDays < 0 || rec.daysSinceWorked < minDays) minDays = rec.daysSinceWorked;
      }
    }
    return getRecoveryColor(minDays);
  };

  const shouldersColor = getRegionColor(['front_delts', 'side_delts', 'rear_delts', 'shoulders']);
  const chestColor = getRegionColor(['chest', 'serratus']);
  const backColor = getRegionColor(['upper_back', 'lats', 'lower_back']);
  const armsColor = getRegionColor(['biceps', 'triceps', 'forearms']);
  const coreColor = getRegionColor(['abs', 'obliques', 'deep_core']);
  const upperLegsColor = getRegionColor(['quads', 'hamstrings', 'glutes', 'hip_flexors', 'adductors', 'abductors']);
  const lowerLegsColor = getRegionColor(['calves', 'shins']);

  const stroke = '#3A3A3A';

  return (
    <View style={styles.container}>
      <Svg width={180} height={260} viewBox="0 0 200 290">
        <G>
          {/* Head */}
          <Ellipse cx="100" cy="24" rx="16" ry="19" fill="#555" stroke={stroke} strokeWidth="0.8" />

          {/* Neck */}
          <Path d="M92 42 Q92 48 94 50 L106 50 Q108 48 108 42" fill="#555" stroke={stroke} strokeWidth="0.5" />

          {/* Shoulders / Traps - curved deltoid caps */}
          <Path d="M94 50 Q80 48 65 55 Q58 58 56 65 L62 68 Q68 60 80 56 L94 54 Z"
            fill={shouldersColor} stroke={stroke} strokeWidth="0.6" opacity={0.92} />
          <Path d="M106 50 Q120 48 135 55 Q142 58 144 65 L138 68 Q132 60 120 56 L106 54 Z"
            fill={shouldersColor} stroke={stroke} strokeWidth="0.6" opacity={0.92} />

          {/* Chest / Upper torso */}
          <Path d="M80 56 Q90 54 100 55 Q110 54 120 56 L122 60 Q116 72 110 78 Q105 82 100 83 Q95 82 90 78 Q84 72 78 60 Z"
            fill={chestColor} stroke={stroke} strokeWidth="0.6" opacity={0.9} />

          {/* Back visible as side lats */}
          <Path d="M78 60 L74 68 Q72 80 73 90 L78 92 L82 80 Q80 70 78 60 Z"
            fill={backColor} stroke={stroke} strokeWidth="0.5" opacity={0.85} />
          <Path d="M122 60 L126 68 Q128 80 127 90 L122 92 L118 80 Q120 70 122 60 Z"
            fill={backColor} stroke={stroke} strokeWidth="0.5" opacity={0.85} />

          {/* Mid torso / obliques */}
          <Path d="M78 92 Q80 84 90 78 Q95 82 100 83 Q105 82 110 78 Q120 84 122 92
                   L124 105 Q122 112 118 118 L82 118 Q78 112 76 105 Z"
            fill={chestColor} stroke={stroke} strokeWidth="0.5" opacity={0.8} />

          {/* Core / Abs overlay */}
          <Path d="M90 88 Q95 86 100 87 Q105 86 110 88 L112 105 Q110 114 108 118
                   L92 118 Q90 114 88 105 Z"
            fill={coreColor} stroke={stroke} strokeWidth="0.6" opacity={0.88} />

          {/* Left upper arm */}
          <Path d="M62 68 Q56 65 54 70 Q50 80 48 92 Q46 100 48 106
                   L54 108 Q56 100 56 92 Q58 80 62 72 Z"
            fill={armsColor} stroke={stroke} strokeWidth="0.6" opacity={0.9} />

          {/* Right upper arm */}
          <Path d="M138 68 Q144 65 146 70 Q150 80 152 92 Q154 100 152 106
                   L146 108 Q144 100 144 92 Q142 80 138 72 Z"
            fill={armsColor} stroke={stroke} strokeWidth="0.6" opacity={0.9} />

          {/* Left forearm */}
          <Path d="M48 106 Q44 112 40 124 Q38 132 38 138
                   L44 140 Q46 134 48 126 Q50 116 54 108 Z"
            fill={armsColor} stroke={stroke} strokeWidth="0.5" opacity={0.85} />

          {/* Right forearm */}
          <Path d="M152 106 Q156 112 160 124 Q162 132 162 138
                   L156 140 Q154 134 152 126 Q150 116 146 108 Z"
            fill={armsColor} stroke={stroke} strokeWidth="0.5" opacity={0.85} />

          {/* Left hand */}
          <Ellipse cx="40" cy="144" rx="5" ry="7" fill={armsColor} opacity={0.7} stroke={stroke} strokeWidth="0.3" />

          {/* Right hand */}
          <Ellipse cx="160" cy="144" rx="5" ry="7" fill={armsColor} opacity={0.7} stroke={stroke} strokeWidth="0.3" />

          {/* Hip / Pelvis bridge */}
          <Path d="M82 118 L118 118 Q120 124 118 130 Q112 135 100 136 Q88 135 82 130 Q80 124 82 118 Z"
            fill={upperLegsColor} stroke={stroke} strokeWidth="0.5" opacity={0.7} />

          {/* Left thigh */}
          <Path d="M82 130 Q84 128 90 130 L92 136
                   Q94 155 92 170 Q90 180 88 188
                   L80 188 Q78 180 78 170 Q76 155 78 140 Z"
            fill={upperLegsColor} stroke={stroke} strokeWidth="0.6" opacity={0.9} />

          {/* Right thigh */}
          <Path d="M118 130 Q116 128 110 130 L108 136
                   Q106 155 108 170 Q110 180 112 188
                   L120 188 Q122 180 122 170 Q124 155 122 140 Z"
            fill={upperLegsColor} stroke={stroke} strokeWidth="0.6" opacity={0.9} />

          {/* Left knee + calf */}
          <Path d="M80 188 L88 188
                   Q90 194 89 200
                   Q88 220 86 238 Q84 248 82 254
                   L76 254 Q76 248 76 238 Q74 220 75 200
                   Q76 194 80 188 Z"
            fill={lowerLegsColor} stroke={stroke} strokeWidth="0.5" opacity={0.88} />

          {/* Right knee + calf */}
          <Path d="M120 188 L112 188
                   Q110 194 111 200
                   Q112 220 114 238 Q116 248 118 254
                   L124 254 Q124 248 124 238 Q126 220 125 200
                   Q124 194 120 188 Z"
            fill={lowerLegsColor} stroke={stroke} strokeWidth="0.5" opacity={0.88} />

          {/* Left foot */}
          <Path d="M76 254 L82 254 Q86 256 88 260 Q88 264 84 266 L72 266 Q68 264 68 260 Q70 256 76 254 Z"
            fill={lowerLegsColor} stroke={stroke} strokeWidth="0.4" opacity={0.7} />

          {/* Right foot */}
          <Path d="M124 254 L118 254 Q114 256 112 260 Q112 264 116 266 L128 266 Q132 264 132 260 Q130 256 124 254 Z"
            fill={lowerLegsColor} stroke={stroke} strokeWidth="0.4" opacity={0.7} />
        </G>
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
    paddingVertical: 4,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
