import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, G, Defs, RadialGradient, Stop, Image as SvgImage } from 'react-native-svg';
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

// X-Ray Style Palette
const PALETTE = {
  skinFill: 'rgba(26, 26, 26, 0.4)',  // Semi-transparent for X-Ray depth
  skinStroke: '#444444',              // Crisp outline
  muscleFresh: '#333333',             // Lighter grey for visibility
  muscleFreshStroke: '#555555',
  muscleActive: '#4ECDC4',            // Teal
  muscleFatigued: '#FF4444',          // Red
  muscleRecovering: '#FFD700',        // Gold
};

const CHAR_IMAGES = {
  male: 'https://customer-assets.emergentagent.com/job_fitfusion-44/artifacts/yugxm43t_9b135b2a-1ec0-4800-8e4a-752ba2899df1.png',
  female: 'https://customer-assets.emergentagent.com/job_fitfusion-44/artifacts/c266c7oi_ChatGPT%20Image%20Feb%2017%2C%202026%2C%2008_38_17%20PM.png'
};

function getMuscleStyle(daysSince: number) {
  // -1: Fresh/Never Worked
  if (daysSince < 0) return { fill: PALETTE.muscleFresh, stroke: PALETTE.muscleFreshStroke, opacity: 0.5, width: 1 };
  
  // 0: Heavy (Just worked)
  if (daysSince === 0) return { fill: PALETTE.muscleFatigued, stroke: PALETTE.muscleFatigued, opacity: 0.6, width: 2 };
  
  // 1-2: Recovering
  if (daysSince <= 2) return { fill: PALETTE.muscleRecovering, stroke: PALETTE.muscleRecovering, opacity: 0.5, width: 1.5 };
  
  // 3+: Ready
  return { fill: PALETTE.muscleActive, stroke: PALETTE.muscleActive, opacity: 0.5, width: 1.5 };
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

// --- HIGH FIDELITY ANATOMY PATHS ---
const PATHS = {
  male: {
    front: {
      silhouette: "M100,20 C112,20 118,28 118,40 C118,50 112,58 100,58 C88,58 82,50 82,40 C82,28 88,20 100,20 M115,55 L130,65 Q150,70 160,90 L165,140 Q160,160 155,180 L165,220 L155,225 L145,190 L135,170 L130,190 L135,260 Q145,290 135,330 L130,380 L110,380 L115,330 L105,260 L105,200 L95,200 L95,260 L85,330 L90,380 L70,380 L65,330 Q55,290 65,260 L70,190 L65,170 L55,190 L45,225 L35,220 L40,180 Q40,160 35,140 L40,90 Q50,70 70,65 L85,55 Z",
      
      head: "M100,20 C112,20 118,28 118,40 C118,50 112,58 100,58 C88,58 82,50 82,40 C82,28 88,20 100,20 Z",
      
      traps: "M85,58 Q100,58 115,58 L130,68 L115,75 L85,75 L70,68 Z",
      chest: "M100,75 L130,75 Q145,85 135,115 Q125,125 100,120 Q75,125 65,115 Q55,85 70,75 L100,75",
      
      shouldersL: "M70,68 Q50,70 40,95 L50,115 L65,115 Q70,90 70,68 Z",
      shouldersR: "M130,68 Q150,70 160,95 L150,115 L135,115 Q130,90 130,68 Z",
      
      bicepsL: "M40,95 Q35,120 40,140 L55,135 Q60,115 50,115 Z",
      bicepsR: "M160,95 Q165,120 160,140 L145,135 Q140,115 150,115 Z",
      
      forearmsL: "M40,140 L35,180 L45,220 L55,180 L55,135 Z",
      forearmsR: "M160,140 L165,180 L155,220 L145,180 L145,135 Z",
      
      abs: "M85,120 L115,120 L110,170 L90,170 Z",
      obliques: "M70,120 L85,120 L90,170 L75,180 Z M130,120 L115,120 L110,170 L125,180 Z",
      
      quadsL: "M75,180 Q60,220 65,260 L85,260 Q90,220 95,190 Z",
      quadsR: "M125,180 Q140,220 135,260 L115,260 Q110,220 105,190 Z",
      
      calvesL: "M65,270 Q55,300 60,330 L80,330 L85,270 Z",
      calvesR: "M135,270 Q145,300 140,330 L120,330 L115,270 Z",
    },
    back: {
      silhouette: "M100,20 C112,20 118,28 118,40 C118,50 112,58 100,58 C88,58 82,50 82,40 C82,28 88,20 100,20 M115,55 L135,65 L160,90 L160,140 L155,180 L165,220 L155,225 L145,190 L135,170 L130,190 L135,260 L130,380 L110,380 L115,330 L105,260 L105,200 L95,200 L95,260 L85,330 L90,380 L70,380 L65,330 L70,260 L65,190 L70,170 L60,190 L50,225 L40,220 L45,180 L40,140 L40,90 L65,65 L85,55 Z",
      
      traps: "M100,58 L125,65 L100,100 L75,65 Z",
      lats: "M75,90 L65,130 L85,160 L100,180 L115,160 L135,130 L125,90 L100,120 Z",
      
      shouldersL: "M70,65 L40,90 L50,110 L75,90 Z",
      shouldersR: "M130,65 L160,90 L150,110 L125,90 Z",
      
      tricepsL: "M50,110 L45,140 L55,135 L60,110 Z",
      tricepsR: "M150,110 L155,140 L145,135 L140,110 Z",
      
      lowerBack: "M85,160 L100,140 L115,160 L110,180 L90,180 Z",
      glutes: "M80,180 Q65,200 80,230 L100,230 L100,180 Z M120,180 Q135,200 120,230 L100,230 L100,180 Z",
      
      hamstringsL: "M80,230 L70,270 L90,270 L95,230 Z",
      hamstringsR: "M120,230 L130,270 L110,270 L105,230 Z",
      
      calvesL: "M70,270 Q60,300 70,330 L85,330 L90,270 Z",
      calvesR: "M130,270 Q140,300 130,330 L115,330 L110,270 Z",
    }
  },
  female: {
    front: {
      silhouette: "M100,22 C110,22 116,29 116,40 C116,50 110,58 100,58 C90,58 84,50 84,40 C84,29 90,22 100,22 M112,58 L125,68 L145,85 L145,130 L140,160 L150,200 L140,205 L135,160 L125,150 L135,180 L135,250 L125,320 L120,380 L105,380 L110,320 L105,250 L105,190 L95,190 L95,250 L95,320 L95,380 L80,380 L75,320 L65,250 L65,180 L75,150 L65,160 L60,205 L50,200 L60,160 L55,130 L55,85 L75,68 L88,58 Z",
      
      head: "M100,22 C110,22 116,29 116,40 C116,50 110,58 100,58 C90,58 84,50 84,40 C84,29 90,22 100,22 Z",
      
      traps: "M88,58 Q100,58 112,58 L125,68 L112,72 L88,72 L75,68 Z",
      chest: "M100,75 L120,75 Q130,85 125,105 Q115,115 100,110 Q85,115 75,105 Q70,85 80,75 L100,75",
      
      shouldersL: "M75,68 L55,85 L60,105 L75,95 Z",
      shouldersR: "M125,68 L145,85 L140,105 L125,95 Z",
      
      bicepsL: "M60,105 Q55,120 60,135 L70,130 Q75,115 65,105 Z",
      bicepsR: "M140,105 Q145,120 140,135 L130,130 Q125,115 135,105 Z",
      
      abs: "M85,110 L115,110 L110,150 L90,150 Z",
      obliques: "M75,110 L85,110 L90,150 L70,160 Z M125,110 L115,110 L110,150 L130,160 Z",
      
      quadsL: "M70,160 Q60,200 65,240 L85,240 Q90,200 95,170 Z",
      quadsR: "M130,160 Q140,200 135,240 L115,240 Q110,200 105,170 Z",
      
      calvesL: "M65,250 Q60,280 65,310 L80,310 L85,250 Z",
      calvesR: "M135,250 Q140,280 135,310 L120,310 L115,250 Z",
    },
    back: {
      silhouette: "M100,22 C110,22 116,29 116,40 C116,50 110,58 100,58 C88,58 82,50 82,40 C82,29 88,22 100,22 M112,58 L125,68 L145,85 L145,130 L140,160 L150,200 L140,205 L135,160 L135,130 L125,90 L100,120 L75,90 L65,130 L65,160 L60,205 L50,200 L60,160 L55,130 L55,85 L75,68 L88,58 Z",
      
      traps: "M100,58 L120,65 L100,90 L80,65 Z",
      lats: "M75,90 L65,130 L85,150 L100,160 L115,150 L135,130 L125,90 L100,120 Z",
      
      shouldersL: "M75,68 L55,85 L60,105 L75,95 Z",
      shouldersR: "M125,68 L145,85 L140,105 L125,95 Z",
      
      tricepsL: "M60,105 L55,135 L65,130 Z",
      tricepsR: "M140,105 L145,135 L135,130 Z",
      
      lowerBack: "M85,150 L100,140 L115,150 L110,165 L90,165 Z",
      glutes: "M80,165 Q65,185 80,215 L100,215 L100,165 Z M120,165 Q135,185 120,215 L100,215 L100,165 Z",
      
      hamstringsL: "M80,215 L70,250 L90,250 L95,215 Z",
      hamstringsR: "M120,215 L130,250 L110,250 L105,215 Z",
      
      calvesL: "M70,260 Q60,290 70,320 L85,320 L90,260 Z",
      calvesR: "M130,260 Q140,290 130,320 L115,320 L110,260 Z",
    }
  }
};

export default function BodyMap({ muscleRecovery }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const { profile } = useProfileStore();
  const gender = (profile?.gender === 'female') ? 'female' : 'male';
  const paths = PATHS[gender];
  const charImage = CHAR_IMAGES[gender];

  // Helper to get muscle styling
  const Muscle = ({ d, groups }: { d: string, groups: string[] }) => {
    if (!d) return null;
    
    let minDays = -1;
    for (const g of groups) {
      const rec = muscleRecovery[g];
      if (rec && rec.daysSinceWorked >= 0) {
        if (minDays < 0 || rec.daysSinceWorked < minDays) minDays = rec.daysSinceWorked;
      }
    }
    
    const style = getMuscleStyle(minDays);
    
    return (
      <Path
        d={d}
        fill={style.fill}
        fillOpacity={style.opacity}
        stroke={style.stroke}
        strokeWidth={style.width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  };

  return (
    <View style={styles.container}>
      {/* Body Map SVG */}
      <View style={styles.svgContainer}>
        <Svg width={200} height={400} viewBox="0 0 200 400">
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="white" stopOpacity="0.2" />
              <Stop offset="1" stopColor="black" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Character Image Base */}
          <SvgImage
            href={charImage}
            x="0"
            y="0"
            width="200"
            height="400"
            preserveAspectRatio="xMidYMid meet"
            opacity={view === 'back' ? 0.3 : 1} // Dim for back view
          />

          {/* Muscle Groups (X-Ray Overlay) */}
          {view === 'front' ? (
            <G id="front-view">
              <Muscle d={paths.front.traps} groups={['upper_back', 'shoulders']} />
              <Muscle d={paths.front.chest} groups={['chest']} />
              
              <Muscle d={paths.front.shouldersL} groups={['front_delts', 'side_delts']} />
              <Muscle d={paths.front.shouldersR} groups={['front_delts', 'side_delts']} />
              
              <Muscle d={paths.front.bicepsL} groups={['biceps']} />
              <Muscle d={paths.front.bicepsR} groups={['biceps']} />
              <Muscle d={paths.front.forearmsL} groups={['forearms']} />
              <Muscle d={paths.front.forearmsR} groups={['forearms']} />
              
              <Muscle d={paths.front.abs} groups={['abs', 'core']} />
              <Muscle d={paths.front.obliques} groups={['obliques', 'core']} />
              
              <Muscle d={paths.front.quadsL} groups={['quads', 'hip_flexors']} />
              <Muscle d={paths.front.quadsR} groups={['quads', 'hip_flexors']} />
              
              <Muscle d={paths.front.calvesL} groups={['shins', 'calves']} />
              <Muscle d={paths.front.calvesR} groups={['shins', 'calves']} />
            </G>
          ) : (
            <G id="back-view">
              {/* Dark overlay for back view if using front image */}
              <Path 
                d={paths.back.silhouette} 
                fill="#000" 
                fillOpacity="0.5" 
                stroke="none"
              />

              <Muscle d={paths.back.traps} groups={['upper_back']} />
              <Muscle d={paths.back.lats} groups={['lats']} />
              
              <Muscle d={paths.back.shouldersL} groups={['rear_delts', 'shoulders']} />
              <Muscle d={paths.back.shouldersR} groups={['rear_delts', 'shoulders']} />
              
              <Muscle d={paths.back.tricepsL} groups={['triceps']} />
              <Muscle d={paths.back.tricepsR} groups={['triceps']} />
              
              <Muscle d={paths.back.lowerBack} groups={['lower_back', 'core']} />
              <Muscle d={paths.back.glutes} groups={['glutes']} />
              
              <Muscle d={paths.back.hamstringsL} groups={['hamstrings']} />
              <Muscle d={paths.back.hamstringsR} groups={['hamstrings']} />
              
              <Muscle d={paths.back.calvesL} groups={['calves']} />
              <Muscle d={paths.back.calvesR} groups={['calves']} />
            </G>
          )}
        </Svg>
      </View>

      {/* View Toggle Button - Simplified for Reliability */}
      <View style={{ marginTop: 10, alignItems: 'center' }}>
        <TouchableOpacity 
          style={styles.toggleButton} 
          onPress={() => setView(v => v === 'front' ? 'back' : 'front')}
          testID="toggle-view-btn"
          activeOpacity={0.7}
        >
          <Text style={styles.toggleText}>{view === 'front' ? 'VIEW BACK' : 'VIEW FRONT'}</Text>
        </TouchableOpacity>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {[
          { color: PALETTE.muscleFresh, label: 'Fresh', stroke: PALETTE.muscleFreshStroke },
          { color: PALETTE.muscleActive, label: 'Ready', stroke: PALETTE.muscleActive },
          { color: PALETTE.muscleRecovering, label: 'Moderate', stroke: PALETTE.muscleRecovering },
          { color: PALETTE.muscleFatigued, label: 'Fatigued', stroke: PALETTE.muscleFatigued },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color, borderColor: item.stroke }]} />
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
    height: 400,
    marginBottom: 8,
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
  },
  toggleText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 20,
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
  },
  legendText: {
    color: '#888',
    fontSize: 11,
  },
});
