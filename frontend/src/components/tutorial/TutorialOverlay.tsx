import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Svg, { Defs, Rect, Mask, Circle } from 'react-native-svg';
import { useTutorialStore } from '../../store/tutorialStore';
import { Ionicons } from '@expo/vector-icons';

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
    position: 'below'
  },
  {
    id: 'type',
    targetId: 'workout_type',
    title: 'Choose Your Style',
    text: 'HIIT for fat burn, Strength for muscle, or Mobility to recover. It\'s up to you!',
    position: 'below'
  },
  {
    id: 'intensity',
    targetId: 'intensity_section',
    title: 'Customize It',
    text: 'Set your level and how much time you have. Even 15 mins is enough for a great session.',
    position: 'below'
  },
  {
    id: 'generate',
    targetId: 'generate_button',
    title: 'Create Plan',
    text: 'Tap here and I\'ll instantly build a unique workout plan just for you.',
    position: 'above'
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
  const { isActive, currentStep, targets, nextStep, stopTutorial, scrollToTarget } = useTutorialStore();

  // Auto-scroll to the current step's target
  useEffect(() => {
    if (!isActive) return;
    const step = STEPS[currentStep];
    if (step?.targetId) {
      // Small delay to let the scroll happen before re-measuring
      const timer = setTimeout(() => {
        scrollToTarget(step.targetId!);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [currentStep, isActive, scrollToTarget]);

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

  // Calculate bubble position - always place it where visible
  let bubbleStyle: any = {};
  if (step.position === 'center' || !target) {
    bubbleStyle = { top: SCREEN_HEIGHT / 2 - 100 };
  } else if (step.position === 'below') {
    // Place bubble below the target, but clamp to screen
    const desiredTop = target.y + target.height + 20;
    if (desiredTop + 200 > SCREEN_HEIGHT) {
      // Not enough room below, place above
      bubbleStyle = { bottom: SCREEN_HEIGHT - target.y + 20 };
    } else {
      bubbleStyle = { top: desiredTop };
    }
  } else if (step.position === 'above') {
    const desiredBottom = SCREEN_HEIGHT - target.y + 20;
    if (target.y < 220) {
      // Not enough room above, place below
      bubbleStyle = { top: target.y + target.height + 20 };
    } else {
      bubbleStyle = { bottom: desiredBottom };
    }
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Dark Overlay with spotlight hole */}
      <TouchableOpacity 
        activeOpacity={1} 
        style={StyleSheet.absoluteFill}
        onPress={handleNext}
      >
        <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <Mask id="mask" x="0" y="0" height="100%" width="100%">
              <Rect height="100%" width="100%" fill="#fff" />
              {target && (
                <Circle
                  cx={spotlightX}
                  cy={spotlightY}
                  r={spotlightR + 10}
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
          {target && (
            <Circle
              cx={spotlightX}
              cy={spotlightY}
              r={spotlightR + 10}
              stroke="#4ECDC4"
              strokeWidth="3"
              fill="none"
              opacity="0.8"
            />
          )}
        </Svg>
      </TouchableOpacity>

      {/* Info Bubble */}
      <View 
        style={[styles.bubbleContainer, bubbleStyle]}
        pointerEvents="box-none"
      >
        <View style={styles.bubble}>
          {/* Step indicator */}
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
            <Ionicons name="information-circle" size={24} color="#4ECDC4" />
            <Text style={styles.bubbleTitle}>{step.title}</Text>
          </View>
          <Text style={styles.bubbleText}>{step.text}</Text>
          
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.skipButton} onPress={stopTutorial}>
              <Text style={styles.skipButtonText}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
              <Text style={styles.nextButtonText}>
                {currentStep === STEPS.length - 1 ? "Let's Go!" : "Next"}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#121212" />
            </TouchableOpacity>
          </View>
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
  bubble: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 14,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2D2D2D',
  },
  stepDotActive: {
    backgroundColor: '#4ECDC4',
    width: 20,
  },
  stepDotDone: {
    backgroundColor: '#4ECDC466',
  },
  bubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  bubbleTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  bubbleText: {
    color: '#CCCCCC',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skipButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  skipButtonText: {
    color: '#666',
    fontSize: 14,
  },
  nextButton: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignItems: 'center',
    gap: 6,
  },
  nextButtonText: {
    color: '#121212',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
