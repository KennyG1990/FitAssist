import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Platform } from 'react-native';
import Svg, { Defs, Rect, Mask, Circle } from 'react-native-svg';
import { useTutorialStore } from '../../store/tutorialStore';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const STEPS = [
  {
    id: 'intro',
    targetId: null,
    title: 'Welcome to FitAssist! 👋',
    text: "I'm your personal AI coach. Let me show you how to build your perfect workout in seconds.",
    position: 'center'
  },
  {
    id: 'muscles',
    targetId: 'muscle_selector',
    title: 'Target Your Body',
    text: 'Tap the muscle groups you want to focus on. I\'ll pick the best exercises for them.',
    position: 'bottom'
  },
  {
    id: 'type',
    targetId: 'workout_type',
    title: 'Choose Your Style',
    text: 'HIIT for fat burn, Strength for muscle, or Mobility to recover. It\'s up to you!',
    position: 'top'
  },
  {
    id: 'intensity',
    targetId: 'intensity_section',
    title: 'Customize It',
    text: 'Set your level and how much time you have. Even 15 mins is enough for a great session.',
    position: 'top'
  },
  {
    id: 'generate',
    targetId: 'generate_button',
    title: 'Create Plan',
    text: 'Tap here and I\'ll instantly build a unique workout plan just for you.',
    position: 'top'
  },
  {
    id: 'outro',
    targetId: null,
    title: 'You\'re Ready! 🚀',
    text: 'That\'s it! Go crush your first workout. You got this!',
    position: 'center'
  }
];

export default function TutorialOverlay() {
  const { isActive, currentStep, targets, nextStep, stopTutorial } = useTutorialStore();
  const insets = useSafeAreaInsets();

  if (!isActive) return null;

  const step = STEPS[currentStep];
  const target = step.targetId ? targets[step.targetId] : null;

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      nextStep();
    } else {
      stopTutorial();
    }
  };

  // Calculate spotlight position
  const spotlightX = target ? target.x + target.width / 2 : SCREEN_WIDTH / 2;
  const spotlightY = target ? target.y + target.height / 2 : SCREEN_HEIGHT / 2;
  const spotlightR = target ? Math.max(target.width, target.height) / 1.5 : 0;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Dark Overlay with Hole */}
      <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Mask id="mask" x="0" y="0" height="100%" width="100%">
            <Rect height="100%" width="100%" fill="#fff" />
            {target && (
              <Circle
                cx={spotlightX}
                cy={spotlightY}
                r={spotlightR + 10} // Add some padding
                fill="black"
              />
            )}
          </Mask>
        </Defs>
        <Rect
          height="100%"
          width="100%"
          fill="rgba(0,0,0,0.8)"
          mask="url(#mask)"
        />
        {/* Glow ring */}
        {target && (
            <Circle
                cx={spotlightX}
                cy={spotlightY}
                r={spotlightR + 10}
                stroke="#4ECDC4"
                strokeWidth="4"
                fill="none"
                opacity="0.8"
            />
        )}
      </Svg>

      {/* Info Bubble */}
      <View 
        style={[
            styles.bubbleContainer,
            step.position === 'center' && styles.centeredBubble,
            step.position === 'bottom' && target && { top: target.y + target.height + 20 },
            step.position === 'top' && target && { bottom: SCREEN_HEIGHT - target.y + 20 },
        ]}
      >
        <View style={styles.bubble}>
            <View style={styles.bubbleHeader}>
                <Ionicons name="information-circle" size={24} color="#4ECDC4" />
                <Text style={styles.bubbleTitle}>{step.title}</Text>
            </View>
            <Text style={styles.bubbleText}>{step.text}</Text>
            <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                <Text style={styles.nextButtonText}>
                    {currentStep === STEPS.length - 1 ? "Let's Go!" : "Next"}
                </Text>
                <Ionicons name="arrow-forward" size={20} color="#121212" />
            </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubbleContainer: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  centeredBubble: {
    top: SCREEN_HEIGHT / 2 - 100,
  },
  bubble: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  bubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  bubbleTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  bubbleText: {
    color: '#CCCCCC',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  nextButton: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    alignSelf: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  nextButtonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
