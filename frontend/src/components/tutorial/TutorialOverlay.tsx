import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTutorialStore } from '../../store/tutorialStore';

const STEPS = [
  {
    icon: 'fitness' as const,
    title: 'Welcome to FitAssist!',
    text: 'Your all-in-one fitness companion. This quick tour covers everything the app can do. Tap Next to walk through each feature.',
  },
  {
    icon: 'body' as const,
    title: 'Recovery Body Map',
    text: 'The body map on your Home screen shows which muscles are fresh (green), moderately fatigued (yellow), or need rest (red) based on recent workouts. Use it to train smarter.',
  },
  {
    icon: 'list' as const,
    title: 'Muscle Selector',
    text: 'Below the body map, tap Upper Body, Core, or Lower Body to expand and pick specific muscles. Mix and match across categories — the app builds a workout around your exact selection.',
  },
  {
    icon: 'barbell' as const,
    title: 'Workout Generation',
    text: 'Choose a workout style (HIIT, Strength, Cardio, Power, Mobility), set your intensity and duration, then hit Generate Workout. The app only suggests exercises matching your saved equipment — bodyweight moves are always included.',
  },
  {
    icon: 'shuffle' as const,
    title: 'Quick Start',
    text: 'Short on time? Tap Quick Start for a surprise workout. The app picks random muscles, type, and intensity for you — great for when you just want to move.',
  },
  {
    icon: 'hardware-chip' as const,
    title: 'Equipment Profile',
    text: 'Head to Profile > My Equipment to tell the app what gear you have (dumbbells, barbell, bands, etc.). Generated workouts will only use exercises you can actually do.',
  },
  {
    icon: 'calendar' as const,
    title: 'Weekly Planner & Calendar',
    text: 'Plan your entire week from Profile > Weekly Planner. Assign workouts, rest days, and nutrition targets to each day. The Calendar view shows your history and upcoming schedule at a glance.',
  },
  {
    icon: 'restaurant' as const,
    title: 'Nutrition & Meal Plan',
    text: 'Each day in your weekly plan includes a personalized macro breakdown and meal suggestions based on your biometrics and workout intensity. Check it from your planner or the Meal Plan screen.',
  },
  {
    icon: 'book' as const,
    title: 'Fitness Notebook',
    text: 'The Notebook tab is your personal fitness journal. Track personal records, log custom exercises, and jot down notes. Everything is saved and searchable.',
  },
  {
    icon: 'people' as const,
    title: 'Community Feed',
    text: 'The Community tab shows workouts shared by other users as visual summary cards. Give kudos to celebrate each other\'s effort.',
  },
  {
    icon: 'trophy' as const,
    title: 'Badges & Leaderboards',
    text: 'Every workout earns FitCoins and keeps your streak alive. The app generates infinite badges and milestones as you progress — check them in Profile > Badges. Compete on the Leaderboard too.',
  },
  {
    icon: 'person' as const,
    title: 'Your Profile',
    text: 'Profile is your hub. Set your biometrics (height, weight, age) for accurate calorie calculations. View your streak goal, workout history, progress charts, and manage your equipment and subscription.',
  },
  {
    icon: 'musical-notes' as const,
    title: 'Spotify Integration',
    text: 'Connect Spotify from your Profile to get workout-style music recommendations. Premium members get in-app playback controls; free users are deep-linked to the Spotify app.',
  },
  {
    icon: 'rocket' as const,
    title: 'You\'re All Set!',
    text: 'That\'s everything! Try tapping Quick Start below for an instant workout, or pick your muscles and generate a custom session. Let\'s get moving!',
  },
];

export default function TutorialOverlay() {
  const { isActive, currentStep, nextStep, prevStep, stopTutorial } = useTutorialStore();

  if (!isActive) return null;

  const step = STEPS[currentStep];
  const isLast = currentStep === STEPS.length - 1;
  const isFirst = currentStep === 0;

  return (
    <View style={styles.wrapper} data-testid="tutorial-overlay">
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
          <TouchableOpacity onPress={stopTutorial} testID="tutorial-skip" accessibilityRole="button">
            <Text style={styles.skipText}>Skip Tour</Text>
          </TouchableOpacity>

          <View style={styles.navButtons}>
            {!isFirst && (
              <TouchableOpacity style={styles.backBtn} onPress={prevStep} testID="tutorial-prev" accessibilityRole="button">
                <Ionicons name="chevron-back" size={16} color="#ccc" />
                <Text style={styles.backBtnText}>Back</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.nextBtn}
              onPress={isLast ? stopTutorial : nextStep}
              testID="tutorial-next"
              accessibilityRole="button"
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
    paddingHorizontal: 12,
    marginBottom: 12,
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
    gap: 3,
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#2D2D2D',
    gap: 2,
  },
  backBtnText: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '600',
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
