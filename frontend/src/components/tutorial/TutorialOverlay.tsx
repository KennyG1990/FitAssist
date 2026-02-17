import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTutorialStore } from '../../store/tutorialStore';

const STEPS = [
  {
    icon: 'fitness' as const,
    title: 'Welcome to FitAssist',
    text: 'Your all-in-one fitness companion. Tap through this quick guide to learn the basics.',
  },
  {
    icon: 'body' as const,
    title: 'Body Map & Muscles',
    text: 'The body map shows your recovery status. Tap a category below it (Upper Body, Core, Lower Body) to pick which muscles to train.',
  },
  {
    icon: 'barbell' as const,
    title: 'Workout Style & Intensity',
    text: 'Scroll down to choose a workout type (HIIT, Strength, etc.), intensity level, and duration. Then hit Generate Workout.',
  },
  {
    icon: 'trophy' as const,
    title: 'Earn & Compete',
    text: 'Every workout earns FitCoins and keeps your streak alive. Check your Profile for badges, leaderboards, and equipment setup.',
  },
  {
    icon: 'musical-notes' as const,
    title: 'Music & More',
    text: 'Connect Spotify from your Profile to get workout playlists. Use the Planner to schedule sessions ahead of time.',
  },
  {
    icon: 'rocket' as const,
    title: 'Ready to Go!',
    text: 'Hit Quick Start below for an instant random workout, or pick your muscles and generate a custom one. Let\'s get moving!',
  },
];

export default function TutorialOverlay() {
  const { isActive, currentStep, nextStep, prevStep, stopTutorial } = useTutorialStore();
  const insets = useSafeAreaInsets();

  if (!isActive) return null;

  const step = STEPS[currentStep];
  const isLast = currentStep === STEPS.length - 1;
  const isFirst = currentStep === 0;

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 4 }]} data-testid="tutorial-overlay">
      <View style={styles.card}>
        {/* Progress bar */}
        <View style={styles.progressRow}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressSeg,
                i <= currentStep ? styles.progressFilled : styles.progressEmpty,
              ]}
            />
          ))}
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.iconCircle}>
            <Ionicons name={step.icon} size={22} color="#121212" />
          </View>
          <View style={styles.textBlock}>
            <Text style={styles.title}>{step.title}</Text>
            <Text style={styles.body}>{step.text}</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity onPress={stopTutorial} data-testid="tutorial-skip">
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>

          <View style={styles.navButtons}>
            {!isFirst && (
              <TouchableOpacity style={styles.backBtn} onPress={prevStep} data-testid="tutorial-prev">
                <Ionicons name="chevron-back" size={18} color="#aaa" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.nextBtn}
              onPress={isLast ? stopTutorial : nextStep}
              data-testid="tutorial-next"
            >
              <Text style={styles.nextText}>{isLast ? "Let's Go!" : 'Next'}</Text>
              <Ionicons name={isLast ? 'checkmark' : 'chevron-forward'} size={16} color="#121212" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Step counter */}
        <Text style={styles.counter}>{currentStep + 1} / {STEPS.length}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  card: {
    backgroundColor: '#1A2A2A',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#4ECDC440',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 14,
  },
  progressSeg: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  progressFilled: {
    backgroundColor: '#4ECDC4',
  },
  progressEmpty: {
    backgroundColor: '#2D2D2D',
  },
  content: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4ECDC4',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  body: {
    color: '#B0B0B0',
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skipText: {
    color: '#666',
    fontSize: 13,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  navButtons: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2D2D2D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtn: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
    gap: 4,
  },
  nextText: {
    color: '#121212',
    fontSize: 13,
    fontWeight: '700',
  },
  counter: {
    color: '#555',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
  },
});
