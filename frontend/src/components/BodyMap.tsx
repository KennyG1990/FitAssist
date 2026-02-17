import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Ellipse, G, Defs, LinearGradient, Stop } from 'react-native-svg';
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
    return 'All recovered — go all out!';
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

  const outline = '#444';

  return (
    <View style={styles.container}>
      <Svg width={160} height={240} viewBox="0 0 200 300">
        <Defs>
          <LinearGradient id="skinShade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#666" stopOpacity="0.15" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.1" />
          </LinearGradient>
        </Defs>
        <G>
          {/* Head - natural oval with slight chin taper */}
          <Path
            d="M100 6 C112 6 120 14 120 25 C120 34 114 42 108 44 C104 46 96 46 92 44 C86 42 80 34 80 25 C80 14 88 6 100 6 Z"
            fill="#444" stroke={outline} strokeWidth="0.6"
          />
          {/* Neck */}
          <Path
            d="M93 44 C93 48 93 52 94 54 L106 54 C107 52 107 48 107 44"
            fill="#444" stroke={outline} strokeWidth="0.5"
          />

          {/* Left Shoulder - rounded deltoid */}
          <Path
            d="M94 54 C88 53 78 52 70 56 C63 60 58 66 57 72 L64 74 C66 68 70 62 78 58 C84 55 90 54 94 54 Z"
            fill={shouldersColor} stroke={outline} strokeWidth="0.5" opacity={0.92}
          />
          {/* Right Shoulder */}
          <Path
            d="M106 54 C112 53 122 52 130 56 C137 60 142 66 143 72 L136 74 C134 68 130 62 122 58 C116 55 110 54 106 54 Z"
            fill={shouldersColor} stroke={outline} strokeWidth="0.5" opacity={0.92}
          />

          {/* Chest - pectoral shape */}
          <Path
            d="M82 58 C88 56 96 55 100 55 C104 55 112 56 118 58 C122 62 124 68 122 76 C118 82 112 86 100 87 C88 86 82 82 78 76 C76 68 78 62 82 58 Z"
            fill={chestColor} stroke={outline} strokeWidth="0.5" opacity={0.9}
          />

          {/* Back / Lats - visible as torso sides */}
          <Path
            d="M78 65 C76 68 74 75 73 84 C72 90 73 96 76 100 L80 96 C78 90 77 82 78 74 Z"
            fill={backColor} stroke={outline} strokeWidth="0.4" opacity={0.85}
          />
          <Path
            d="M122 65 C124 68 126 75 127 84 C128 90 127 96 124 100 L120 96 C122 90 123 82 122 74 Z"
            fill={backColor} stroke={outline} strokeWidth="0.4" opacity={0.85}
          />

          {/* Mid-torso / obliques */}
          <Path
            d="M76 100 C78 92 82 86 88 83 C94 86 100 87 100 87 C100 87 106 86 112 83 C118 86 122 92 124 100 L126 112 C124 118 120 124 118 126 L82 126 C80 124 76 118 74 112 Z"
            fill={chestColor} stroke={outline} strokeWidth="0.4" opacity={0.75}
          />

          {/* Core / Abs - defined center panel */}
          <Path
            d="M92 90 C96 88 100 88 100 88 C100 88 104 88 108 90 L110 100 C111 108 110 116 109 122 L108 126 L92 126 L91 122 C90 116 89 108 90 100 Z"
            fill={coreColor} stroke={outline} strokeWidth="0.5" opacity={0.88}
          />
          {/* Subtle ab lines */}
          <Path d="M100 92 L100 124" stroke={outline} strokeWidth="0.3" opacity={0.25} />
          <Path d="M92 100 L108 100" stroke={outline} strokeWidth="0.2" opacity={0.2} />
          <Path d="M91 108 L109 108" stroke={outline} strokeWidth="0.2" opacity={0.2} />
          <Path d="M91 116 L109 116" stroke={outline} strokeWidth="0.2" opacity={0.2} />

          {/* Left Upper Arm - natural bicep curve */}
          <Path
            d="M64 74 C60 72 56 74 54 78 C51 84 48 92 47 100 C46 106 47 110 48 114 L56 114 C55 108 55 102 56 94 C58 86 60 78 64 74 Z"
            fill={armsColor} stroke={outline} strokeWidth="0.5" opacity={0.9}
          />
          {/* Right Upper Arm */}
          <Path
            d="M136 74 C140 72 144 74 146 78 C149 84 152 92 153 100 C154 106 153 110 152 114 L144 114 C145 108 145 102 144 94 C142 86 140 78 136 74 Z"
            fill={armsColor} stroke={outline} strokeWidth="0.5" opacity={0.9}
          />

          {/* Left Forearm - tapered */}
          <Path
            d="M48 114 C46 118 42 128 40 136 C38 142 37 148 38 152 L44 152 C45 148 46 142 47 136 C49 128 52 120 56 114 Z"
            fill={armsColor} stroke={outline} strokeWidth="0.4" opacity={0.85}
          />
          {/* Right Forearm */}
          <Path
            d="M152 114 C154 118 158 128 160 136 C162 142 163 148 162 152 L156 152 C155 148 154 142 153 136 C151 128 148 120 144 114 Z"
            fill={armsColor} stroke={outline} strokeWidth="0.4" opacity={0.85}
          />

          {/* Left Hand */}
          <Path
            d="M38 152 C36 154 34 158 35 162 C36 166 40 168 44 166 C46 164 46 158 44 152 Z"
            fill={armsColor} stroke={outline} strokeWidth="0.3" opacity={0.7}
          />
          {/* Right Hand */}
          <Path
            d="M162 152 C164 154 166 158 165 162 C164 166 160 168 156 166 C154 164 154 158 156 152 Z"
            fill={armsColor} stroke={outline} strokeWidth="0.3" opacity={0.7}
          />

          {/* Hip / Pelvis */}
          <Path
            d="M82 126 L118 126 C120 130 120 136 118 140 C114 144 108 146 100 147 C92 146 86 144 82 140 C80 136 80 130 82 126 Z"
            fill={upperLegsColor} stroke={outline} strokeWidth="0.4" opacity={0.7}
          />

          {/* Left Thigh - natural quad shape */}
          <Path
            d="M82 140 C86 142 90 144 94 146 C96 160 96 174 94 186 C92 194 90 198 88 202 L78 202 C76 198 76 192 76 184 C74 172 74 158 78 146 Z"
            fill={upperLegsColor} stroke={outline} strokeWidth="0.5" opacity={0.9}
          />
          {/* Right Thigh */}
          <Path
            d="M118 140 C114 142 110 144 106 146 C104 160 104 174 106 186 C108 194 110 198 112 202 L122 202 C124 198 124 192 124 184 C126 172 126 158 122 146 Z"
            fill={upperLegsColor} stroke={outline} strokeWidth="0.5" opacity={0.9}
          />

          {/* Left Knee cap */}
          <Path
            d="M78 202 L88 202 C90 206 90 210 88 212 L78 212 C76 210 76 206 78 202 Z"
            fill={lowerLegsColor} stroke={outline} strokeWidth="0.3" opacity={0.6}
          />
          {/* Right Knee cap */}
          <Path
            d="M122 202 L112 202 C110 206 110 210 112 212 L122 212 C124 210 124 206 122 202 Z"
            fill={lowerLegsColor} stroke={outline} strokeWidth="0.3" opacity={0.6}
          />

          {/* Left Calf - natural bulge shape */}
          <Path
            d="M78 212 L88 212 C90 218 90 226 88 236 C86 246 84 256 82 264 L76 264 C75 256 74 248 74 238 C74 228 75 218 78 212 Z"
            fill={lowerLegsColor} stroke={outline} strokeWidth="0.5" opacity={0.88}
          />
          {/* Right Calf */}
          <Path
            d="M122 212 L112 212 C110 218 110 226 112 236 C114 246 116 256 118 264 L124 264 C125 256 126 248 126 238 C126 228 125 218 122 212 Z"
            fill={lowerLegsColor} stroke={outline} strokeWidth="0.5" opacity={0.88}
          />

          {/* Left Foot */}
          <Path
            d="M76 264 L82 264 C84 266 86 270 86 274 C85 278 80 280 74 278 C70 276 68 272 70 268 C72 266 74 264 76 264 Z"
            fill={lowerLegsColor} stroke={outline} strokeWidth="0.3" opacity={0.7}
          />
          {/* Right Foot */}
          <Path
            d="M124 264 L118 264 C116 266 114 270 114 274 C115 278 120 280 126 278 C130 276 132 272 130 268 C128 266 126 264 124 264 Z"
            fill={lowerLegsColor} stroke={outline} strokeWidth="0.3" opacity={0.7}
          />
        </G>
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        {[
          { color: '#2D2D2D', label: 'Fresh', border: true },
          { color: '#4ECDC4', label: 'Ready', border: false },
          { color: '#FFD700', label: 'Moderate', border: false },
          { color: '#FF4444', label: 'Rest', border: false },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: item.color },
                item.border && { borderWidth: 1, borderColor: '#555' },
              ]}
            />
            <Text style={styles.legendText}>{item.label}</Text>
          </View>
        ))}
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
