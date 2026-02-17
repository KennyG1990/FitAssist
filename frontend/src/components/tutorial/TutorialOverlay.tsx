import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Svg, { Defs, Rect as SvgRect, Mask } from 'react-native-svg';
import { useTutorialStore, TargetMeasurement } from '../../store/tutorialStore';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PADDING = 10;
const BORDER_RADIUS = 14;

const STEPS = [
  {
    id: 'intro',
    targetId: null,
    title: 'Welcome to FitAssist!',
    text: 'Your all-in-one fitness companion. Track recovery, generate smart workouts, earn badges, and train with your favorite music. Let me show you around.',
    position: 'center',
  },
  {
    id: 'readiness',
    targetId: 'readiness_area',
    title: 'Daily Readiness & Streaks',
    text: 'Your readiness score tells you if your body is primed to train. Keep your streak alive to earn bonus FitCoins and unlock badges!',
    position: 'below',
  },
  {
    id: 'body_map',
    targetId: 'body_map_area',
    title: 'Recovery Heatmap',
    text: 'This body map shows your muscle recovery status. Green = ready, Yellow = moderate, Red = needs rest. Use it to plan smarter workouts.',
    position: 'below',
  },
  {
    id: 'muscles',
    targetId: 'muscle_selector',
    title: 'Target & Fine-Tune',
    text: 'Tap a body category to expand it and pick individual muscles. Select just Chest and Triceps, or go full Upper Body \u2014 it\'s your call.',
    position: 'below',
  },
  {
    id: 'type',
    targetId: 'workout_type',
    title: 'Choose Your Style',
    text: 'HIIT for max burn, Strength for muscle, Power for explosiveness, or Mobility to recover. Pick what fits your day.',
    position: 'below',
  },
  {
    id: 'intensity',
    targetId: 'intensity_section',
    title: 'Set Intensity & Time',
    text: 'Match your energy level and schedule. Even 15 minutes is enough for a solid session.',
    position: 'below',
  },
  {
    id: 'generate',
    targetId: 'generate_button',
    title: 'Generate Your Workout',
    text: 'Hit this button to build a personalized workout. Or use Quick Start above for a random surprise workout!',
    position: 'above',
  },
  {
    id: 'outro',
    targetId: null,
    title: 'You\'re All Set!',
    text: 'Explore your Profile for Badges, Equipment setup, Leaderboards, and Spotify integration. Every workout earns FitCoins. Now go crush it!',
    position: 'center',
  },
];

export default function TutorialOverlay() {
  const { isActive, currentStep, targets, nextStep, stopTutorial, scrollToTarget } = useTutorialStore();
  const [ready, setReady] = useState(false);

  // On step change: scroll to target, wait for re-measure, then show
  useEffect(() => {
    if (!isActive) return;
    setReady(false);
    const step = STEPS[currentStep];

    if (step?.targetId) {
      scrollToTarget(step.targetId);
      // Wait for scroll + re-measure to settle
      const timer = setTimeout(() => setReady(true), 550);
      return () => clearTimeout(timer);
    } else {
      // Center steps (intro/outro) — show immediately
      setReady(true);
    }
  }, [currentStep, isActive]);

  if (!isActive) return null;
  if (!ready) return null; // Don't render while scrolling/measuring

  const step = STEPS[currentStep];
  const target: TargetMeasurement | null = step.targetId ? targets[step.targetId] : null;

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      nextStep();
    } else {
      stopTutorial();
    }
  };

  // Rounded rect cutout coordinates
  const cutX = target ? target.x - PADDING : 0;
  const cutY = target ? target.y - PADDING : 0;
  const cutW = target ? target.width + PADDING * 2 : 0;
  const cutH = target ? target.height + PADDING * 2 : 0;

  // Position the info bubble relative to the target
  let bubbleStyle: any = {};
  const BUBBLE_HEIGHT = 200;
  if (step.position === 'center' || !target) {
    bubbleStyle = { top: SCREEN_HEIGHT / 2 - 100 };
  } else if (step.position === 'below') {
    const desiredTop = cutY + cutH + 14;
    // If bubble would overflow bottom, place it above
    if (desiredTop + BUBBLE_HEIGHT > SCREEN_HEIGHT - 60) {
      bubbleStyle = { bottom: SCREEN_HEIGHT - cutY + 14 };
    } else {
      bubbleStyle = { top: desiredTop };
    }
  } else if (step.position === 'above') {
    const desiredBottom = SCREEN_HEIGHT - cutY + 14;
    if (cutY < BUBBLE_HEIGHT + 40) {
      bubbleStyle = { top: cutY + cutH + 14 };
    } else {
      bubbleStyle = { bottom: desiredBottom };
    }
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <TouchableOpacity
        activeOpacity={1}
        style={StyleSheet.absoluteFill}
        onPress={handleNext}
      >
        <Svg height={SCREEN_HEIGHT} width={SCREEN_WIDTH} style={StyleSheet.absoluteFill}>
          <Defs>
            <Mask id="spotMask" x="0" y="0" width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
              <SvgRect x="0" y="0" width={SCREEN_WIDTH} height={SCREEN_HEIGHT} fill="#fff" />
              {target && (
                <SvgRect
                  x={cutX}
                  y={cutY}
                  width={cutW}
                  height={cutH}
                  rx={BORDER_RADIUS}
                  ry={BORDER_RADIUS}
                  fill="black"
                />
              )}
            </Mask>
          </Defs>
          {/* Dark overlay with cutout */}
          <SvgRect
            x="0" y="0"
            width={SCREEN_WIDTH} height={SCREEN_HEIGHT}
            fill="rgba(0,0,0,0.82)"
            mask="url(#spotMask)"
          />
          {/* Highlight border around cutout */}
          {target && (
            <SvgRect
              x={cutX}
              y={cutY}
              width={cutW}
              height={cutH}
              rx={BORDER_RADIUS}
              ry={BORDER_RADIUS}
              stroke="#4ECDC4"
              strokeWidth="2.5"
              fill="none"
              opacity="0.9"
            />
          )}
        </Svg>
      </TouchableOpacity>

      {/* Info bubble */}
      <View style={[styles.bubbleContainer, bubbleStyle]} pointerEvents="box-none">
        <View style={styles.bubble}>
          <View style={styles.stepIndicator}>
            {STEPS.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.stepDot,
                  i === currentStep && styles.stepDotActive,
                  i < currentStep && styles.stepDotDone,
                ]}
              />
            ))}
          </View>

          <View style={styles.bubbleHeader}>
            <Ionicons name="information-circle" size={22} color="#4ECDC4" />
            <Text style={styles.bubbleTitle}>{step.title}</Text>
          </View>
          <Text style={styles.bubbleText}>{step.text}</Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.skipButton} onPress={stopTutorial} data-testid="tutorial-skip">
              <Text style={styles.skipButtonText}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.nextButton} onPress={handleNext} data-testid="tutorial-next">
              <Text style={styles.nextButtonText}>
                {currentStep === STEPS.length - 1 ? "Let's Go!" : 'Next'}
              </Text>
              <Ionicons name="arrow-forward" size={16} color="#121212" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubbleContainer: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  bubble: {
    backgroundColor: '#1E1E1E',
    borderRadius: 18,
    padding: 18,
    width: '100%',
    borderWidth: 1,
    borderColor: '#4ECDC4',
    elevation: 10,
  },
  stepIndicator: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 12 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2D2D2D' },
  stepDotActive: { backgroundColor: '#4ECDC4', width: 20 },
  stepDotDone: { backgroundColor: '#4ECDC466' },
  bubbleHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  bubbleTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: 'bold', flex: 1 },
  bubbleText: { color: '#CCCCCC', fontSize: 14, lineHeight: 21, marginBottom: 16 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skipButton: { paddingVertical: 8, paddingHorizontal: 14 },
  skipButtonText: { color: '#666', fontSize: 13 },
  nextButton: {
    flexDirection: 'row', backgroundColor: '#4ECDC4', paddingVertical: 9,
    paddingHorizontal: 18, borderRadius: 22, alignItems: 'center', gap: 5,
  },
  nextButtonText: { color: '#121212', fontSize: 14, fontWeight: 'bold' },
});
