import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform } from 'react-native';
import Svg, { Path, G, Defs, RadialGradient, Stop } from 'react-native-svg';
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
  skinStroke: '#444444',              
  muscleFresh: '#333333',             
  muscleFreshStroke: '#555555',
  muscleActive: '#4ECDC4',            
  muscleFatigued: '#FF4444',          
  muscleRecovering: '#FFD700',        
};

const CHAR_IMAGES = {
  male: require('../../assets/images/body_male.png'),
  female: require('../../assets/images/body_female_v3.png')
};

function getMuscleStyle(daysSince: number) {
  if (daysSince < 0) return { fill: PALETTE.muscleFresh, stroke: PALETTE.muscleFreshStroke, opacity: 0.5, width: 1 };
  if (daysSince === 0) return { fill: PALETTE.muscleFatigued, stroke: PALETTE.muscleFatigued, opacity: 0.6, width: 2 };
  if (daysSince <= 2) return { fill: PALETTE.muscleRecovering, stroke: PALETTE.muscleRecovering, opacity: 0.5, width: 1.5 };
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
      // Adjusted for new cartoon image (Larger head, lower body start)
      traps: "M88,85 Q100,85 112,85 L125,92 L112,96 L88,96 L75,92 Z",
      chest: "M100,100 L120,100 Q130,110 125,125 Q115,135 100,130 Q85,135 75,125 Q70,110 80,100 L100,100",
      
      shouldersL: "M75,92 L55,105 L60,125 L75,115 Z",
      shouldersR: "M125,92 L145,105 L140,125 L125,115 Z",
      
      bicepsL: "M60,125 Q55,140 60,155 L70,150 Q75,135 65,125 Z",
      bicepsR: "M140,125 Q145,140 140,155 L130,150 Q125,135 135,125 Z",
      
      abs: "M85,130 L115,130 L110,170 L90,170 Z",
      obliques: "M75,130 L85,130 L90,170 L70,180 Z M125,130 L115,130 L110,170 L130,180 Z",
      
      quadsL: "M70,180 Q60,220 65,260 L85,260 Q90,220 95,190 Z",
      quadsR: "M130,180 Q140,220 135,260 L115,260 Q110,220 105,190 Z",
      
      calvesL: "M65,270 Q60,300 65,330 L80,330 L85,270 Z",
      calvesR: "M135,270 Q140,300 135,330 L120,330 L115,270 Z",
    },
    back: {
      // Silhouette mainly for blocking, updated for consistency
      silhouette: "M100,30 C110,30 116,37 116,48 C116,58 110,66 100,66 C90,66 84,58 84,48 C84,37 90,30 100,30 M112,85 L125,92 L145,105 L145,150 L140,180 L150,220 L140,225 L135,180 L135,150 L125,110 L100,140 L75,110 L65,150 L65,180 L60,225 L50,220 L60,180 L55,150 L55,105 L75,92 L88,85 Z",
      
      traps: "M100,85 L120,92 L100,110 L80,92 Z",
      lats: "M75,110 L65,150 L85,170 L100,180 L115,170 L135,150 L125,110 L100,140 Z",
      
      shouldersL: "M75,92 L55,105 L60,125 L75,115 Z",
      shouldersR: "M125,92 L145,105 L140,125 L125,115 Z",
      
      tricepsL: "M60,125 L55,155 L65,150 Z",
      tricepsR: "M140,125 L145,155 L135,150 Z",
      
      lowerBack: "M85,170 L100,160 L115,170 L110,185 L90,185 Z",
      glutes: "M80,185 Q65,205 80,235 L100,235 L100,185 Z M120,185 Q135,205 120,235 L100,235 L100,185 Z",
      
      hamstringsL: "M80,235 L70,270 L90,270 L95,235 Z",
      hamstringsR: "M120,235 L130,270 L110,270 L105,235 Z",
      
      calvesL: "M70,280 Q60,310 70,340 L85,340 L90,280 Z",
      calvesR: "M130,280 Q140,310 130,340 L115,340 L110,280 Z",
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
      {/* Body Map Container */}
      <View style={styles.mapWrapper}>
        
        {/* Layer 1: Character Image */}
        <Image 
          source={charImage}
          style={styles.bodyImage}
          resizeMode="contain"
        />

        {/* Layer 2: Dark Overlay for Back View */}
        {view === 'back' && (
          <View style={styles.backOverlay} />
        )}

        {/* Layer 3: SVG Muscle Overlays */}
        <Svg width={200} height={400} viewBox="0 0 200 400" style={styles.svgOverlay}>
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="white" stopOpacity="0.2" />
              <Stop offset="1" stopColor="black" stopOpacity="0" />
            </RadialGradient>
          </Defs>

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

      {/* View Toggle Button */}
      <View style={{ marginTop: 10, alignItems: 'center' }}>
        <TouchableOpacity 
          style={styles.toggleButton} 
          onPress={() => setView(v => v === 'front' ? 'back' : 'front')}
          activeOpacity={0.7}
        >
          <Ionicons name="repeat" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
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
  mapWrapper: {
    width: 200,
    height: 400,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  bodyImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  backOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    zIndex: 1,
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 2,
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
