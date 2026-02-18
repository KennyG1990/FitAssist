import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import Svg, { Path, G, Defs, LinearGradient, Stop, RadialGradient } from 'react-native-svg';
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

// Color Palette for X-Ray Look
const COLORS = {
  fresh: '#2A2A2A',      // Dark grey (dormant)
  freshStroke: '#444444',
  heavy: '#FF4444',      // Red (Fatigued)
  moderate: '#FFD700',   // Gold (Recovering)
  recovered: '#4ECDC4',  // Teal (Ready)
  skinOutline: '#555555',
  skinFill: 'rgba(0,0,0,0.3)',
};

function getRecoveryColorInfo(daysSince: number) {
  if (daysSince < 0) return { fill: COLORS.fresh, stroke: COLORS.freshStroke, opacity: 0.5, glow: false };
  if (daysSince === 0) return { fill: COLORS.heavy, stroke: COLORS.heavy, opacity: 0.7, glow: true };
  if (daysSince === 1) return { fill: COLORS.moderate, stroke: COLORS.moderate, opacity: 0.6, glow: true };
  if (daysSince === 2) return { fill: COLORS.moderate, stroke: COLORS.moderate, opacity: 0.5, glow: false };
  return { fill: COLORS.recovered, stroke: COLORS.recovered, opacity: 0.6, glow: true };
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

// --- SVG PATHS ---
// Improved organic paths for realistic "X-Ray" look

const PATHS = {
  male: {
    front: {
      silhouette: "M60,110 Q50,130 55,160 Q58,180 50,210 Q45,230 50,250 L60,380 L80,380 L85,300 L95,300 L100,380 L120,380 L130,250 Q135,230 130,210 Q122,180 125,160 Q130,130 120,110 Q140,110 155,130 L160,190 L145,190 L130,135 Q135,115 120,105 L115,80 L125,75 Q115,60 100,60 Q85,60 75,75 L65,80 L60,105 Q45,115 50,135 L35,190 L50,190 L55,130 Q70,110 60,110 Z",
      
      traps: "M75,75 Q87,65 100,65 Q113,65 125,75 L115,80 L100,75 L85,80 Z",
      neck: "M85,60 L115,60 L115,68 Q100,72 85,68 Z",
      
      chest: "M100,80 L85,80 Q70,90 75,120 Q90,125 100,120 Q110,125 125,120 Q130,90 115,80 L100,80",
      
      frontDelts: "M60,105 Q55,80 75,75 L85,80 L80,110 L60,105 Z", // Left
      frontDeltsR: "M140,105 Q145,80 125,75 L115,80 L120,110 L140,105 Z", // Right

      sideDelts: "M60,105 L50,135 Q45,115 60,105", // Left
      sideDeltsR: "M140,105 L150,135 Q155,115 140,105", // Right

      biceps: "M50,135 Q45,155 50,170 L65,165 Q70,145 60,135 Z", // Left
      bicepsR: "M150,135 Q155,155 150,170 L135,165 Q130,145 140,135 Z", // Right

      forearms: "M50,170 L40,210 L55,210 L65,165 Z", // Left
      forearmsR: "M150,170 L160,210 L145,210 L135,165 Z", // Right

      abs: "M90,120 L110,120 L108,165 L92,165 Z", // Rectus Abdominis strip
      obliques: "M75,120 L90,120 L92,165 L75,160 Z", // Left
      obliquesR: "M125,120 L110,120 L108,165 L125,160 Z", // Right
      
      quads: "M80,190 Q65,230 70,270 L95,270 Q90,230 80,190 Z", // Left
      quadsR: "M120,190 Q135,230 130,270 L105,270 Q110,230 120,190 Z", // Right
      
      adductors: "M95,200 L95,250 L85,200 Z", // Left inner
      adductorsR: "M105,200 L105,250 L115,200 Z", // Right inner

      calves: "M70,290 Q60,320 65,350 L80,350 L85,290 Z", // Left
      calvesR: "M130,290 Q140,320 135,350 L120,350 L115,290 Z", // Right
      
      shins: "M85,290 L80,350 L90,350 L95,290 Z", // Left
      shinsR: "M115,290 L120,350 L110,350 L105,290 Z", // Right
    },
    back: {
      silhouette: "M60,110 L50,210 L60,380 L140,380 L150,210 L140,110 Z", // Simplified
      
      traps: "M100,65 L125,75 L100,105 L75,75 Z", // Diamond shape
      rearDelts: "M75,75 L55,95 L75,105 L85,90 Z",
      rearDeltsR: "M125,75 L145,95 L125,105 L115,90 Z",
      
      lats: "M75,105 L85,160 L100,180 L115,160 L125,105 L100,140 Z",
      
      lowerBack: "M85,160 L100,140 L115,160 L110,180 L90,180 Z",
      
      glutes: "M85,180 Q65,200 85,230 L100,230 L100,180 Z", // Left
      glutesR: "M115,180 Q135,200 115,230 L100,230 L100,180 Z", // Right
      
      hamstrings: "M85,230 L70,290 L95,290 L100,230 Z", // Left
      hamstringsR: "M115,230 L130,290 L105,290 L100,230 Z", // Right
      
      calves: "M70,290 Q60,320 70,350 L90,350 L95,290 Z", // Left
      calvesR: "M130,290 Q140,320 130,350 L110,350 L105,290 Z", // Right
      
      triceps: "M55,95 L50,140 L65,135 L75,105 Z", // Left
      tricepsR: "M145,95 L150,140 L135,135 L125,105 Z", // Right
    }
  },
  female: {
    front: {
      // Female silhouette: Curvier hips, narrower shoulders, tapered waist
      silhouette: "M65,110 Q58,130 65,160 Q70,180 60,210 Q55,230 60,250 L70,380 L85,380 L90,300 L110,300 L115,380 L130,380 L140,250 Q145,230 140,210 Q130,180 135,160 Q142,130 135,110 Q150,110 160,130 L165,190 L150,190 L140,135 Q145,115 135,105 L130,80 L135,75 Q125,60 100,60 Q75,60 65,75 L70,80 L65,105 Q55,115 60,135 L50,190 L35,190 L40,130 Q50,110 65,110 Z",

      traps: "M80,75 Q90,70 100,70 Q110,70 120,75 L115,80 L100,78 L85,80 Z",
      neck: "M88,60 L112,60 L112,68 Q100,70 88,68 Z",

      chest: "M100,85 L85,85 Q75,95 80,115 Q90,120 100,115 Q110,120 120,115 Q125,95 115,85 L100,85", // Smoother

      frontDelts: "M65,105 Q62,85 80,80 L85,85 L82,110 L65,105 Z",
      frontDeltsR: "M135,105 Q138,85 120,80 L115,85 L118,110 L135,105 Z",

      sideDelts: "M65,105 L58,130 Q55,115 65,105",
      sideDeltsR: "M135,105 L142,130 Q145,115 135,105",

      biceps: "M58,130 Q55,150 60,165 L70,160 Q75,140 68,130 Z",
      bicepsR: "M142,130 Q145,150 140,165 L130,160 Q125,140 132,130 Z",

      forearms: "M60,165 L55,200 L65,200 L70,160 Z",
      forearmsR: "M140,165 L145,200 L135,200 L130,160 Z",

      abs: "M92,120 L108,120 L106,160 L94,160 Z", // More tapered
      obliques: "M80,120 L92,120 L94,160 L80,155 Z",
      obliquesR: "M120,120 L108,120 L106,160 L120,155 Z",

      quads: "M82,190 Q70,230 75,270 L95,270 Q92,230 85,190 Z", // Smoother curve
      quadsR: "M118,190 Q130,230 125,270 L105,270 Q108,230 115,190 Z",

      adductors: "M95,200 L95,250 L88,200 Z",
      adductorsR: "M105,200 L105,250 L112,200 Z",

      calves: "M75,290 Q68,320 72,350 L85,350 L88,290 Z",
      calvesR: "M125,290 Q132,320 128,350 L115,350 L112,290 Z",

      shins: "M88,290 L85,350 L92,350 L95,290 Z",
      shinsR: "M112,290 L115,350 L108,350 L105,290 Z",
    },
    back: {
      silhouette: "M65,110 L58,210 L70,380 L130,380 L142,210 L135,110 Z", // Simplified
      
      traps: "M100,68 L120,75 L100,100 L80,75 Z",
      rearDelts: "M80,75 L65,95 L80,105 L90,90 Z",
      rearDeltsR: "M120,75 L135,95 L120,105 L110,90 Z",
      
      lats: "M80,105 L88,150 L100,170 L112,150 L120,105 L100,135 Z", // Higher insertion
      
      lowerBack: "M88,150 L100,135 L112,150 L108,170 L92,170 Z",
      
      glutes: "M92,170 Q70,190 85,225 L100,225 L100,170 Z", // Curvier
      glutesR: "M108,170 Q130,190 115,225 L100,225 L100,170 Z",
      
      hamstrings: "M85,225 L75,290 L95,290 L100,225 Z",
      hamstringsR: "M115,225 L125,290 L105,290 L100,225 Z",
      
      calves: "M75,290 Q65,320 75,350 L90,350 L95,290 Z",
      calvesR: "M125,290 Q135,320 125,350 L110,350 L105,290 Z",
      
      triceps: "M60,95 L58,140 L70,135 L75,105 Z",
      tricepsR: "M140,95 L142,140 L130,135 L125,105 Z",
    }
  }
};

export default function BodyMap({ muscleRecovery }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const { profile } = useProfileStore();
  
  // Determine gender - default to male if not specified
  const gender = (profile?.gender === 'female') ? 'female' : 'male';
  const paths = PATHS[gender];

  const getStyle = (groups: string[]) => {
    let minDays = -1;
    for (const g of groups) {
      const rec = muscleRecovery[g];
      if (rec && rec.daysSinceWorked >= 0) {
        if (minDays < 0 || rec.daysSinceWorked < minDays) minDays = rec.daysSinceWorked;
      }
    }
    return getRecoveryColorInfo(minDays);
  };

  // Helper component for muscles to reduce repetition
  const Muscle = ({ d, groups }: { d: string, groups: string[] }) => {
    if (!d) return null;
    const style = getStyle(groups);
    return (
      <Path
        d={d}
        fill={style.fill}
        fillOpacity={style.opacity}
        stroke={style.stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  };

  const Head = () => (
    <Path 
      d={gender === 'male' 
        ? "M100,20 C110,20 116,28 116,40 C116,50 110,60 100,60 C90,60 84,50 84,40 C84,28 90,20 100,20 Z"
        : "M100,22 C109,22 114,29 114,40 C114,50 109,58 100,58 C91,58 86,50 86,40 C86,29 91,22 100,22 Z"
      } 
      fill="#444" 
      stroke="#555" 
      strokeWidth="1" 
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.svgContainer}>
        <Svg width={200} height={400} viewBox="0 0 200 420">
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
              <Stop offset="0%" stopColor="white" stopOpacity="0.3" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Render based on view and gender */}
          {view === 'front' ? (
            <G id="front-view" testID="front-view">
              {/* Silhouette Base (Skin) */}
              <Path 
                d={paths.front.silhouette} 
                fill={COLORS.skinFill} 
                stroke={COLORS.skinOutline} 
                strokeWidth="0.5" 
              />
              <Head />

              {/* Muscles */}
              <Muscle d={paths.front.neck} groups={['upper_back']} />
              <Muscle d={paths.front.traps} groups={['upper_back', 'shoulders']} />
              
              <Muscle d={paths.front.frontDelts} groups={['front_delts', 'shoulders']} />
              <Muscle d={paths.front.frontDeltsR} groups={['front_delts', 'shoulders']} />
              <Muscle d={paths.front.sideDelts} groups={['side_delts', 'shoulders']} />
              <Muscle d={paths.front.sideDeltsR} groups={['side_delts', 'shoulders']} />
              
              <Muscle d={paths.front.chest} groups={['chest']} />
              
              <Muscle d={paths.front.biceps} groups={['biceps']} />
              <Muscle d={paths.front.bicepsR} groups={['biceps']} />
              <Muscle d={paths.front.forearms} groups={['forearms']} />
              <Muscle d={paths.front.forearmsR} groups={['forearms']} />
              
              <Muscle d={paths.front.abs} groups={['abs', 'core']} />
              <Muscle d={paths.front.obliques} groups={['obliques', 'core']} />
              <Muscle d={paths.front.obliquesR} groups={['obliques', 'core']} />
              
              <Muscle d={paths.front.quads} groups={['quads']} />
              <Muscle d={paths.front.quadsR} groups={['quads']} />
              <Muscle d={paths.front.adductors} groups={['adductors']} />
              <Muscle d={paths.front.adductorsR} groups={['adductors']} />
              
              <Muscle d={paths.front.shins} groups={['shins']} />
              <Muscle d={paths.front.shinsR} groups={['shins']} />
              <Muscle d={paths.front.calves} groups={['calves']} />
              <Muscle d={paths.front.calvesR} groups={['calves']} />
            </G>
          ) : (
            <G id="back-view" testID="back-view">
              <Path 
                d={paths.back.silhouette} 
                fill={COLORS.skinFill} 
                stroke={COLORS.skinOutline} 
                strokeWidth="0.5" 
              />
              <Head />

              <Muscle d={paths.back.traps} groups={['upper_back']} />
              <Muscle d={paths.back.rearDelts} groups={['rear_delts', 'shoulders']} />
              <Muscle d={paths.back.rearDeltsR} groups={['rear_delts', 'shoulders']} />
              
              <Muscle d={paths.back.lats} groups={['lats']} />
              <Muscle d={paths.back.lowerBack} groups={['lower_back', 'core']} />
              
              <Muscle d={paths.back.triceps} groups={['triceps']} />
              <Muscle d={paths.back.tricepsR} groups={['triceps']} />
              
              <Muscle d={paths.back.glutes} groups={['glutes']} />
              <Muscle d={paths.back.glutesR} groups={['glutes']} />
              
              <Muscle d={paths.back.hamstrings} groups={['hamstrings']} />
              <Muscle d={paths.back.hamstringsR} groups={['hamstrings']} />
              
              <Muscle d={paths.back.calves} groups={['calves']} />
              <Muscle d={paths.back.calvesR} groups={['calves']} />
            </G>
          )}
        </Svg>
      </View>

      {/* Toggle Button */}
      <Pressable 
        style={({ pressed }) => [
          styles.toggleButton,
          pressed && { opacity: 0.7 }
        ]} 
        onPress={() => setView(v => v === 'front' ? 'back' : 'front')}
        testID="toggle-view-btn"
        accessibilityRole="button"
      >
        <Ionicons name="repeat" size={20} color="#FFFFFF" />
        <Text style={styles.toggleText}>{view === 'front' ? 'VIEW BACK' : 'VIEW FRONT'}</Text>
      </Pressable>

      {/* Legend */}
      <View style={styles.legend}>
        {[
          { color: COLORS.fresh, label: 'Fresh', stroke: COLORS.freshStroke },
          { color: COLORS.recovered, label: 'Ready', stroke: COLORS.recovered },
          { color: COLORS.moderate, label: 'Moderate', stroke: COLORS.moderate },
          { color: COLORS.heavy, label: 'Fatigued', stroke: COLORS.heavy },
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
    position: 'relative',
    height: 400,
  },
  toggleButton: {
    marginTop: 10,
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
    fontSize: 12,
    fontWeight: 'bold',
  },
  legend: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  legendText: {
    color: '#AAA',
    fontSize: 12,
  },
});
