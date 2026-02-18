import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import Svg, { Path, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import { MuscleGroup } from '../data/exerciseDatabase';
import { Ionicons } from '@expo/vector-icons';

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
  if (daysSince < 0) return '#2D2D2D'; // Fresh/Not worked
  if (daysSince === 0) return '#FF4444'; // Heavy (Just worked)
  if (daysSince === 1) return '#FF8C00'; // Moderate
  if (daysSince === 2) return '#FFD700'; // Recovering
  return '#4ECDC4'; // Fully Recovered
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
  const [view, setView] = useState<'front' | 'back'>('front');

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

  // --- Front Muscle Colors ---
  const frontDeltsColor = getRegionColor(['front_delts', 'shoulders']);
  const sideDeltsColor = getRegionColor(['side_delts', 'shoulders']);
  const bicepsColor = getRegionColor(['biceps']);
  const forearmsColor = getRegionColor(['forearms']);
  const chestColor = getRegionColor(['chest']);
  const serratusColor = getRegionColor(['serratus_anterior', 'obliques']); // Serratus often works with obliques
  const absColor = getRegionColor(['abs', 'core']);
  const obliquesColor = getRegionColor(['obliques', 'core']);
  const quadsColor = getRegionColor(['quads']);
  const adductorsColor = getRegionColor(['adductors']);
  const abductorsColor = getRegionColor(['abductors']);
  const shinsColor = getRegionColor(['shins']);
  const trapsColor = getRegionColor(['upper_back']); // Upper traps visible from front
  const latsFrontColor = getRegionColor(['lats']); // Lats visible from front

  // --- Back Muscle Colors ---
  const upperBackColor = getRegionColor(['upper_back']);
  const latsColor = getRegionColor(['lats']);
  const rearDeltsColor = getRegionColor(['rear_delts', 'shoulders']);
  const tricepsColor = getRegionColor(['triceps']);
  const lowerBackColor = getRegionColor(['lower_back', 'core']);
  const glutesColor = getRegionColor(['glutes']);
  const hamstringsColor = getRegionColor(['hamstrings']);
  const calvesColor = getRegionColor(['calves']);

  const outline = '#000';
  const strokeWidth = "1";

  // Shared Head/Neck (neutral)
  const Head = () => (
    <Path d="M100,20 C110,20 116,28 116,40 C116,50 110,60 100,60 C90,60 84,50 84,40 C84,28 90,20 100,20 Z" fill="#444" stroke={outline} strokeWidth={strokeWidth} />
  );

  return (
    <View style={styles.container}>
      <View style={styles.svgContainer}>
        <Svg width={200} height={400} viewBox="0 0 200 420">
          <Defs>
            <LinearGradient id="muscleGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="white" stopOpacity="0.2" />
              <Stop offset="1" stopColor="black" stopOpacity="0.1" />
            </LinearGradient>
          </Defs>

          {view === 'front' ? (
            <G id="front-view" testID="front-view">
               {/* --- FRONT BODY --- */}
              
              {/* Traps (Upper) */}
              <Path d="M84,65 L100,65 L116,65 L130,75 L116,60 L100,60 L84,60 L70,75 Z" fill={trapsColor} stroke={outline} strokeWidth={strokeWidth} />
              
              {/* Neck */}
              <Path d="M92,60 L108,60 L108,68 L92,68 Z" fill="#444" stroke={outline} strokeWidth={strokeWidth} />
              <Head />

              {/* Lats (Wings visible from front) */}
              <Path d="M70,110 Q60,140 70,170 L80,170 L80,110 Z" fill={latsFrontColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M130,110 Q140,140 130,170 L120,170 L120,110 Z" fill={latsFrontColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Shoulders (Front/Side Delts) */}
              {/* Left */}
              <Path d="M70,75 Q55,75 50,95 Q55,115 70,110 Z" fill={sideDeltsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M70,75 L85,80 L80,110 L70,110 Z" fill={frontDeltsColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Right */}
              <Path d="M130,75 Q145,75 150,95 Q145,115 130,110 Z" fill={sideDeltsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M130,75 L115,80 L120,110 L130,110 Z" fill={frontDeltsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Chest (Pecs) */}
              <Path d="M100,80 L85,80 Q75,90 80,120 L100,120 Z" fill={chestColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M100,80 L115,80 Q125,90 120,120 L100,120 Z" fill={chestColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Arms (Biceps/Forearms) */}
              {/* Left Bicep */}
              <Path d="M50,95 Q45,120 50,140 L70,135 Q75,115 70,110 Z" fill={bicepsColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Right Bicep */}
              <Path d="M150,95 Q155,120 150,140 L130,135 Q125,115 130,110 Z" fill={bicepsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Left Forearm */}
              <Path d="M50,140 Q40,160 40,190 L55,190 Q65,160 70,135 Z" fill={forearmsColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Right Forearm */}
              <Path d="M150,140 Q160,160 160,190 L145,190 Q135,160 130,135 Z" fill={forearmsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Abs (Rectus Abdominis - Segmented) */}
              {/* Top Abs */}
              <Path d="M90,120 L110,120 L108,135 L92,135 Z" fill={absColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Mid Abs */}
              <Path d="M92,135 L108,135 L106,150 L94,150 Z" fill={absColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Lower Abs */}
              <Path d="M94,150 L106,150 L104,165 L96,165 Z" fill={absColor} stroke={outline} strokeWidth={strokeWidth} />
              
              {/* Obliques & Serratus */}
              {/* Left */}
              <Path d="M80,120 L90,120 L94,150 L96,165 L80,170 Z" fill={obliquesColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Serratus fingers */}
              <Path d="M80,120 L75,130 L80,135" fill="none" stroke={outline} strokeWidth="1" />
              <Path d="M80,135 L75,145 L80,150" fill="none" stroke={outline} strokeWidth="1" />
              
              {/* Right */}
              <Path d="M120,120 L110,120 L106,150 L104,165 L120,170 Z" fill={obliquesColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Serratus fingers */}
              <Path d="M120,120 L125,130 L120,135" fill="none" stroke={outline} strokeWidth="1" />
              <Path d="M120,135 L125,145 L120,150" fill="none" stroke={outline} strokeWidth="1" />

              {/* Legs (Quads, Adductors, Abductors, Shins) */}
              {/* Pelvis/Hips */}
              <Path d="M80,170 L120,170 L115,190 L85,190 Z" fill={obliquesColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Left Thigh */}
              {/* Outer Quad (Vastus Lateralis) + Abductor */}
              <Path d="M85,190 L65,220 Q60,250 70,280 L85,280 L85,190 Z" fill={quadsColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Inner Quad (Vastus Medialis) + Rectus Femoris */}
              <Path d="M85,190 L100,200 L95,280 L85,280 Z" fill={quadsColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Adductor (Inner Thigh) */}
              <Path d="M100,200 L100,240 L95,280" fill={adductorsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Right Thigh */}
              {/* Outer Quad */}
              <Path d="M115,190 L135,220 Q140,250 130,280 L115,280 L115,190 Z" fill={quadsColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Inner Quad */}
              <Path d="M115,190 L100,200 L105,280 L115,280 Z" fill={quadsColor} stroke={outline} strokeWidth={strokeWidth} />
              {/* Adductor */}
              <Path d="M100,200 L100,240 L105,280" fill={adductorsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Knees */}
              <Path d="M70,280 L95,280 L92,300 L73,300 Z" fill="#555" stroke={outline} strokeWidth={strokeWidth} opacity={0.5} />
              <Path d="M130,280 L105,280 L108,300 L127,300 Z" fill="#555" stroke={outline} strokeWidth={strokeWidth} opacity={0.5} />

              {/* Shins & Calves */}
              {/* Left Leg */}
              <Path d="M73,300 L92,300 L90,380 L75,380 Z" fill={shinsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M73,300 Q65,320 68,350 L75,380" fill={calvesColor} stroke={outline} strokeWidth={strokeWidth} /> {/* Calf visible from front */}
              
              {/* Right Leg */}
              <Path d="M127,300 L108,300 L110,380 L125,380 Z" fill={shinsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M127,300 Q135,320 132,350 L125,380" fill={calvesColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Feet */}
              <Path d="M75,380 L90,380 L95,395 L70,395 Z" fill="#444" stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M125,380 L110,380 L105,395 L130,395 Z" fill="#444" stroke={outline} strokeWidth={strokeWidth} />

            </G>
          ) : (
            <G id="back-view" testID="back-view">
              {/* --- BACK BODY --- */}
              
              {/* Neck */}
              <Path d="M92,60 L108,60 L108,68 L92,68 Z" fill="#444" stroke={outline} strokeWidth={strokeWidth} />
              <Head />

              {/* Traps (Diamond) */}
              <Path d="M100,65 L130,75 L100,110 L70,75 Z" fill={upperBackColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Rear Delts & Shoulders */}
              <Path d="M70,75 L50,95 L70,110 L80,100 Z" fill={rearDeltsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M130,75 L150,95 L130,110 L120,100 Z" fill={rearDeltsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Triceps (Back of Arm) */}
              <Path d="M50,95 L45,140 L70,135 L70,110 Z" fill={tricepsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M150,95 L155,140 L130,135 L130,110 Z" fill={tricepsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Forearms (Extensors) */}
              <Path d="M45,140 L40,190 L55,190 L70,135 Z" fill={forearmsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M155,140 L160,190 L145,190 L130,135 Z" fill={forearmsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Lats (V-Shape) */}
              <Path d="M70,110 L80,170 L100,190 L120,170 L130,110 L100,150 Z" fill={latsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Lower Back (Erectors) */}
              <Path d="M80,170 L100,150 L120,170 L115,190 L85,190 Z" fill={lowerBackColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Glutes */}
              <Path d="M85,190 L115,190 L115,220 L100,240 L85,220 Z" fill={glutesColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M85,190 L65,220 L85,240 L100,240 L85,220 Z" fill={glutesColor} stroke={outline} strokeWidth={strokeWidth} /> {/* Left Glute */}
              <Path d="M115,190 L135,220 L115,240 L100,240 L115,220 Z" fill={glutesColor} stroke={outline} strokeWidth={strokeWidth} /> {/* Right Glute */}

              {/* Hamstrings */}
              <Path d="M85,240 L100,240 L95,300 L73,300 L65,250 Z" fill={hamstringsColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M115,240 L100,240 L105,300 L127,300 L135,250 Z" fill={hamstringsColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Calves (Gastrocnemius) */}
              <Path d="M73,300 L95,300 L90,360 L75,360 Q65,330 73,300 Z" fill={calvesColor} stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M127,300 L105,300 L110,360 L125,360 Q135,330 127,300 Z" fill={calvesColor} stroke={outline} strokeWidth={strokeWidth} />

              {/* Achilles/Ankles */}
              <Path d="M75,360 L90,360 L90,380 L75,380 Z" fill="#555" stroke={outline} strokeWidth={strokeWidth} opacity={0.6} />
              <Path d="M125,360 L110,360 L110,380 L125,380 Z" fill="#555" stroke={outline} strokeWidth={strokeWidth} opacity={0.6} />

              {/* Feet (Back) */}
              <Path d="M75,380 L90,380 L95,395 L70,395 Z" fill="#444" stroke={outline} strokeWidth={strokeWidth} />
              <Path d="M125,380 L110,380 L105,395 L130,395 Z" fill="#444" stroke={outline} strokeWidth={strokeWidth} />

            </G>
          )}
        </Svg>
        
        {/* Toggle Button */}
        <Pressable 
          style={({ pressed }) => [
            styles.toggleButton,
            pressed && { opacity: 0.7 }
          ]} 
          onPress={() => setView(v => v === 'front' ? 'back' : 'front')}
          testID="toggle-view-btn"
        >
          <Ionicons name="repeat" size={20} color="#FFFFFF" />
          <Text style={styles.toggleText}>{view === 'front' ? 'View Back' : 'View Front'}</Text>
        </Pressable>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {[
          { color: '#2D2D2D', label: 'Fresh' },
          { color: '#4ECDC4', label: 'Ready' },
          { color: '#FFD700', label: 'Moderate' },
          { color: '#FF4444', label: 'Fatigued' },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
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
    paddingVertical: 10,
  },
  svgContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    // marginBottom: 40, // Removed extra margin as button is now relative
  },
  toggleButton: {
    marginTop: 10, // Space between SVG and button
    backgroundColor: '#333',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#555',
  },
  toggleText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  legend: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#444',
  },
  legendText: {
    color: '#999',
    fontSize: 11,
  },
});
