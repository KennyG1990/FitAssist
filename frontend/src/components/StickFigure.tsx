import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, G } from 'react-native-svg';
import { Exercise } from '../data/exerciseDatabase';

// -- Types & Interfaces --

interface Point {
  x: number;
  y: number;
}

interface StickFigurePose {
  head: Point;
  // Body is a line from neck to hips
  neck: Point;
  hips: Point;
  // Limbs
  lShoulder: Point;
  lElbow: Point;
  lHand: Point;
  rShoulder: Point;
  rElbow: Point;
  rHand: Point;
  lHip: Point;
  lKnee: Point;
  lFoot: Point;
  rHip: Point;
  rKnee: Point;
  rFoot: Point;
}

// -- Poses Definitions (100x100 Grid) --

const DEFAULT_POSE: StickFigurePose = {
  head: { x: 50, y: 20 },
  neck: { x: 50, y: 30 },
  hips: { x: 50, y: 60 },
  lShoulder: { x: 50, y: 30 }, lElbow: { x: 35, y: 40 }, lHand: { x: 30, y: 50 },
  rShoulder: { x: 50, y: 30 }, rElbow: { x: 65, y: 40 }, rHand: { x: 70, y: 50 },
  lHip: { x: 50, y: 60 }, lKnee: { x: 40, y: 75 }, lFoot: { x: 40, y: 90 },
  rHip: { x: 50, y: 60 }, rKnee: { x: 60, y: 75 }, rFoot: { x: 60, y: 90 },
};

const POSES: Record<string, StickFigurePose> = {
  standing: DEFAULT_POSE,
  
  squat: {
    ...DEFAULT_POSE,
    head: { x: 50, y: 35 },
    neck: { x: 50, y: 45 },
    hips: { x: 50, y: 75 },
    lHip: { x: 50, y: 75 }, lKnee: { x: 30, y: 70 }, lFoot: { x: 35, y: 90 },
    rHip: { x: 50, y: 75 }, rKnee: { x: 70, y: 70 }, rFoot: { x: 65, y: 90 },
    lShoulder: { x: 50, y: 45 }, lElbow: { x: 35, y: 55 }, lHand: { x: 45, y: 50 },
    rShoulder: { x: 50, y: 45 }, rElbow: { x: 65, y: 55 }, rHand: { x: 55, y: 50 },
  },

  lunge: {
    ...DEFAULT_POSE,
    head: { x: 50, y: 25 },
    neck: { x: 50, y: 35 },
    hips: { x: 50, y: 60 },
    lHip: { x: 50, y: 60 }, lKnee: { x: 30, y: 75 }, lFoot: { x: 30, y: 90 }, // Front leg
    rHip: { x: 50, y: 60 }, rKnee: { x: 70, y: 80 }, rFoot: { x: 80, y: 90 }, // Back leg
  },

  pushup: { // Horizontal
    head: { x: 15, y: 65 },
    neck: { x: 20, y: 70 },
    hips: { x: 60, y: 70 },
    lShoulder: { x: 20, y: 70 }, lElbow: { x: 25, y: 80 }, lHand: { x: 25, y: 90 }, // Supporting arm
    rShoulder: { x: 20, y: 70 }, rElbow: { x: 25, y: 80 }, rHand: { x: 25, y: 90 },
    lHip: { x: 60, y: 70 }, lKnee: { x: 75, y: 70 }, lFoot: { x: 90, y: 90 },
    rHip: { x: 60, y: 70 }, rKnee: { x: 75, y: 70 }, rFoot: { x: 90, y: 90 },
  },

  plank: { // Similar to pushup but elbows down
    head: { x: 15, y: 70 },
    neck: { x: 20, y: 75 },
    hips: { x: 60, y: 75 },
    lShoulder: { x: 20, y: 75 }, lElbow: { x: 20, y: 90 }, lHand: { x: 30, y: 90 },
    rShoulder: { x: 20, y: 75 }, rElbow: { x: 20, y: 90 }, rHand: { x: 30, y: 90 },
    lHip: { x: 60, y: 75 }, lKnee: { x: 75, y: 75 }, lFoot: { x: 90, y: 90 },
    rHip: { x: 60, y: 75 }, rKnee: { x: 75, y: 75 }, rFoot: { x: 90, y: 90 },
  },

  crunch: { // Lying on back
    head: { x: 20, y: 80 },
    neck: { x: 25, y: 85 },
    hips: { x: 50, y: 85 },
    lShoulder: { x: 25, y: 85 }, lElbow: { x: 35, y: 75 }, lHand: { x: 25, y: 75 }, // Hands behind head
    rShoulder: { x: 25, y: 85 }, rElbow: { x: 35, y: 75 }, rHand: { x: 25, y: 75 },
    lHip: { x: 50, y: 85 }, lKnee: { x: 70, y: 65 }, lFoot: { x: 70, y: 90 }, // Knees up
    rHip: { x: 50, y: 85 }, rKnee: { x: 70, y: 65 }, rFoot: { x: 70, y: 90 },
  },

  running: {
    head: { x: 55, y: 20 },
    neck: { x: 55, y: 30 },
    hips: { x: 50, y: 60 },
    lShoulder: { x: 55, y: 30 }, lElbow: { x: 40, y: 40 }, lHand: { x: 50, y: 35 }, // Arm swing fwd
    rShoulder: { x: 55, y: 30 }, rElbow: { x: 70, y: 40 }, rHand: { x: 60, y: 45 }, // Arm swing back
    lHip: { x: 50, y: 60 }, lKnee: { x: 70, y: 55 }, lFoot: { x: 65, y: 70 }, // Leg high
    rHip: { x: 50, y: 60 }, rKnee: { x: 40, y: 70 }, rFoot: { x: 30, y: 90 }, // Leg planted
  },

  jumping_jack: {
    head: { x: 50, y: 20 },
    neck: { x: 50, y: 30 },
    hips: { x: 50, y: 60 },
    lShoulder: { x: 50, y: 30 }, lElbow: { x: 30, y: 20 }, lHand: { x: 20, y: 10 }, // Arms up
    rShoulder: { x: 50, y: 30 }, rElbow: { x: 70, y: 20 }, rHand: { x: 80, y: 10 },
    lHip: { x: 50, y: 60 }, lKnee: { x: 35, y: 75 }, lFoot: { x: 20, y: 90 }, // Legs wide
    rHip: { x: 50, y: 60 }, rKnee: { x: 65, y: 75 }, rFoot: { x: 80, y: 90 },
  },

  arms_up: { // Pressing
    ...DEFAULT_POSE,
    lElbow: { x: 30, y: 25 }, lHand: { x: 30, y: 10 },
    rElbow: { x: 70, y: 25 }, rHand: { x: 70, y: 10 },
  },

  arms_out: { // Flys/Raises
    ...DEFAULT_POSE,
    lElbow: { x: 30, y: 30 }, lHand: { x: 10, y: 30 },
    rElbow: { x: 70, y: 30 }, rHand: { x: 90, y: 30 },
  },

  bridge: { // Glute bridge
    head: { x: 20, y: 90 },
    neck: { x: 25, y: 90 },
    hips: { x: 50, y: 70 }, // Hips lifted
    lShoulder: { x: 25, y: 90 }, lElbow: { x: 35, y: 90 }, lHand: { x: 45, y: 90 },
    rShoulder: { x: 25, y: 90 }, rElbow: { x: 35, y: 90 }, rHand: { x: 45, y: 90 },
    lHip: { x: 50, y: 70 }, lKnee: { x: 70, y: 70 }, lFoot: { x: 70, y: 90 },
    rHip: { x: 50, y: 70 }, rKnee: { x: 70, y: 70 }, rFoot: { x: 70, y: 90 },
  },
  
  bending: { // Deadlift/Row
    head: { x: 70, y: 40 },
    neck: { x: 65, y: 45 },
    hips: { x: 30, y: 60 },
    lShoulder: { x: 65, y: 45 }, lElbow: { x: 65, y: 60 }, lHand: { x: 65, y: 75 }, // Arms hanging
    rShoulder: { x: 65, y: 45 }, rElbow: { x: 65, y: 60 }, rHand: { x: 65, y: 75 },
    lHip: { x: 30, y: 60 }, lKnee: { x: 35, y: 75 }, lFoot: { x: 35, y: 90 },
    rHip: { x: 30, y: 60 }, rKnee: { x: 35, y: 75 }, rFoot: { x: 35, y: 90 },
  }
};

// -- Mapper Function --

export const getPoseForExercise = (exerciseName: string): keyof typeof POSES => {
  const name = exerciseName.toLowerCase();
  
  if (name.includes('squat') || name.includes('sit')) return 'squat';
  if (name.includes('lunge') || name.includes('split')) return 'lunge';
  if (name.includes('push-up') || name.includes('push up') || name.includes('burpee') || name.includes('mountain')) return 'pushup';
  if (name.includes('plank')) return 'plank';
  if (name.includes('crunch') || name.includes('bug') || name.includes('scissor') || name.includes('flutter')) return 'crunch';
  if (name.includes('run') || name.includes('jog') || name.includes('high knee') || name.includes('butt kick') || name.includes('skater')) return 'running';
  if (name.includes('jump') || name.includes('jack') || name.includes('hop')) return 'jumping_jack';
  if (name.includes('press') || name.includes('extension') || name.includes('thruster')) return 'arms_up';
  if (name.includes('raise') || name.includes('fly') || name.includes('circle') || name.includes('arm')) return 'arms_out';
  if (name.includes('bridge') || name.includes('thrust')) return 'bridge';
  if (name.includes('row') || name.includes('deadlift') || name.includes('pull') || name.includes('good morning')) return 'bending';
  
  return 'standing';
};

// -- Component --

interface StickFigureProps {
  poseName: string;
  size?: number;
  color?: string;
}

export default function StickFigure({ poseName, size = 100, color = '#4ECDC4' }: StickFigureProps) {
  const pose = POSES[poseName] || POSES['standing'];
  const strokeWidth = 6; // Thicker lines for better visibility

  return (
    <Svg height={size} width={size} viewBox="0 0 100 100">
      <G stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {/* Head */}
        <Circle cx={pose.head.x} cy={pose.head.y} r={8} fill="transparent" />
        
        {/* Body */}
        <Line x1={pose.neck.x} y1={pose.neck.y} x2={pose.hips.x} y2={pose.hips.y} />
        
        {/* Left Arm (Behind) */}
        <Line x1={pose.lShoulder.x} y1={pose.lShoulder.y} x2={pose.lElbow.x} y2={pose.lElbow.y} opacity={0.7} />
        <Line x1={pose.lElbow.x} y1={pose.lElbow.y} x2={pose.lHand.x} y2={pose.lHand.y} opacity={0.7} />
        
        {/* Right Arm (Front) */}
        <Line x1={pose.rShoulder.x} y1={pose.rShoulder.y} x2={pose.rElbow.x} y2={pose.rElbow.y} />
        <Line x1={pose.rElbow.x} y1={pose.rElbow.y} x2={pose.rHand.x} y2={pose.rHand.y} />
        
        {/* Left Leg (Behind) */}
        <Line x1={pose.lHip.x} y1={pose.lHip.y} x2={pose.lKnee.x} y2={pose.lKnee.y} opacity={0.7} />
        <Line x1={pose.lKnee.x} y1={pose.lKnee.y} x2={pose.lFoot.x} y2={pose.lFoot.y} opacity={0.7} />
        
        {/* Right Leg (Front) */}
        <Line x1={pose.rHip.x} y1={pose.rHip.y} x2={pose.rKnee.x} y2={pose.rKnee.y} />
        <Line x1={pose.rKnee.x} y1={pose.rKnee.y} x2={pose.rFoot.x} y2={pose.rFoot.y} />
      </G>
    </Svg>
  );
}
