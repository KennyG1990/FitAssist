import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWorkoutStore } from '../src/store/workoutStore';
import { useAuth } from '../src/context/AuthContext';
import { useProfileStore } from '../src/store/profileStore';
import { MUSCLE_GROUP_DISPLAY } from '../src/data/exerciseDatabase';
import ShareWorkoutModal from '../src/components/ShareWorkoutModal';
import { useThemeStore } from '../src/store/themeStore';

const { width } = Dimensions.get('window');

// Pre-computed confetti positions for stable rendering
const CONFETTI_DATA = Array.from({ length: 20 }, (_, i) => ({
  left: (i * 47 + 13) % 100,
  top: (i * 31 + 7) % 40,
  rotation: (i * 67) % 360,
  color: ['#4ECDC4', '#FFE66D', '#FF6B6B', '#95E1D3', '#DDA0DD'][i % 5],
}));

interface WorkoutSummary {
  calories_burned: number;
  coins_earned: number;
  streak_bonus: number;
  new_streak: number;
  workout_type: string;
  duration_minutes: number;
}

export default function WorkoutComplete() {
  const { workoutHistory, currentWorkout, selectedMuscleGroups, selectedWorkoutType, selectedIntensity, selectedDuration, resetWorkout } = useWorkoutStore();
  const { user, getToken, fetchUser } = useAuth();
  const { profile } = useProfileStore();
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [streakBonus, setStreakBonus] = useState(0);
  const [newStreak, setNewStreak] = useState(0);
  const [syncComplete, setSyncComplete] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const coinCountAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Celebration animations
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(confettiAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(confettiAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Sync with backend - send workout details for calorie calculation
    const syncWorkout = async () => {
      if (!user) return;
      const token = await getToken();
      if (!token) return;

      // Calculate exercise count from the current workout
      const numExercises = currentWorkout
        ? currentWorkout.warmup.length + currentWorkout.main.length + currentWorkout.cooldown.length
        : 5;

      try {
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/workouts/complete`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            duration_minutes: selectedDuration,
            workout_type: selectedWorkoutType,
            intensity: selectedIntensity,
            num_exercises: numExercises,
            muscle_groups_count: selectedMuscleGroups.length || 3,
            body_weight_kg: profile.weight || undefined,
            age: profile.age || undefined,
            gender: profile.gender || undefined,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const summary: WorkoutSummary = data.workout_summary;

          setCaloriesBurned(summary.calories_burned);
          setCoinsEarned(summary.coins_earned);
          setStreakBonus(summary.streak_bonus);
          setNewStreak(summary.new_streak);
          setSyncComplete(true);

          // Animate the coin count
          Animated.spring(coinCountAnim, {
            toValue: 1,
            friction: 4,
            tension: 50,
            useNativeDriver: true,
          }).start();

          fetchUser(); // Refresh user state
        }
      } catch (error) {
        console.error('Failed to sync workout:', error);
      }
    };

    syncWorkout();
  }, []);

  const handleGoHome = () => {
    resetWorkout();
    router.replace('/');
  };

  const totalWorkouts = workoutHistory.length;

  // Use backend streak if synced, else calculate locally
  const displayStreak = syncComplete ? newStreak : (() => {
    if (workoutHistory.length === 0) return 0;
    let streak = 1;
    const today = new Date().toDateString();
    const dates = workoutHistory.map(w => new Date(w.date).toDateString());
    if (dates[0] !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (dates[0] !== yesterday.toDateString()) return 0;
    }
    for (let i = 1; i < dates.length; i++) {
      const prevDate = new Date(dates[i - 1]);
      const currDate = new Date(dates[i]);
      prevDate.setDate(prevDate.getDate() - 1);
      if (prevDate.toDateString() === currDate.toDateString()) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  })();

  return (
    <SafeAreaView style={styles.container}>
      {/* Confetti-like decorations */}
      <Animated.View
        style={[
          styles.confettiContainer,
          {
            opacity: confettiAnim.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0.3, 1, 0.3],
            }),
          },
        ]}
      >
        {CONFETTI_DATA.map((confetti, i) => (
          <View
            key={i}
            style={[
              styles.confetti,
              {
                left: `${confetti.left}%`,
                top: `${confetti.top}%`,
                backgroundColor: confetti.color,
                transform: [{ rotate: `${confetti.rotation}deg` }],
              },
            ]}
          />
        ))}
      </Animated.View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Trophy Animation */}
        <Animated.View
          style={[
            styles.trophyContainer,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={styles.trophyCircle}>
            <Ionicons name="trophy" size={80} color="#FFE66D" />
          </View>
        </Animated.View>

        {/* Congratulations Text */}
        <Animated.View style={[styles.textContainer, { opacity: fadeAnim }]}>
          <Text style={styles.congratsText}>Workout Complete!</Text>
          <Text style={styles.motivationText}>Great job crushing it today!</Text>
        </Animated.View>

        {/* Calories & Coins Hero Card */}
        {syncComplete && (
          <Animated.View style={[styles.rewardCard, { opacity: fadeAnim, transform: [{ scale: coinCountAnim }] }]}>
            {/* Calories Burned */}
            <View style={styles.rewardRow}>
              <View style={styles.rewardIconCircle}>
                <Ionicons name="flame" size={28} color="#FF6B6B" />
              </View>
              <View style={styles.rewardInfo}>
                <Text style={styles.rewardValue}>{caloriesBurned}</Text>
                <Text style={styles.rewardLabel}>Calories Burned</Text>
              </View>
            </View>

            <View style={styles.rewardDivider} />

            {/* Coins Earned */}
            <View style={styles.rewardRow}>
              <View style={[styles.rewardIconCircle, { backgroundColor: '#2D2800' }]}>
                <Ionicons name="cash" size={28} color="#FFD700" />
              </View>
              <View style={styles.rewardInfo}>
                <Text style={[styles.rewardValue, { color: '#FFD700' }]}>+{coinsEarned}</Text>
                <Text style={styles.rewardLabel}>FitCoins Earned</Text>
              </View>
            </View>

            {/* Streak Bonus */}
            {streakBonus > 0 && (
              <>
                <View style={styles.rewardDivider} />
                <View style={styles.streakBonusRow}>
                  <Ionicons name="star" size={18} color="#FFE66D" />
                  <Text style={styles.streakBonusText}>
                    7-Day Streak Bonus: +{streakBonus} coins!
                  </Text>
                </View>
              </>
            )}
          </Animated.View>
        )}

        {/* Coins loading indicator if not synced yet */}
        {!syncComplete && user && (
          <Animated.View style={[styles.syncingCard, { opacity: fadeAnim }]}>
            <Ionicons name="sync" size={20} color="#666" />
            <Text style={styles.syncingText}>Calculating rewards...</Text>
          </Animated.View>
        )}

        {/* Stats Card */}
        <Animated.View style={[styles.statsCard, { opacity: fadeAnim }]}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={28} color="#4ECDC4" />
              <Text style={styles.statValue}>{selectedDuration}</Text>
              <Text style={styles.statLabel}>Minutes</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="flame-outline" size={28} color="#FF6B6B" />
              <Text style={styles.statValue}>{displayStreak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="fitness-outline" size={28} color="#FFE66D" />
              <Text style={styles.statValue}>{totalWorkouts}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
          </View>
        </Animated.View>

        {/* Worked Muscles */}
        {selectedMuscleGroups.length > 0 && (
          <Animated.View style={[styles.musclesCard, { opacity: fadeAnim }]}>
            <Text style={styles.musclesTitle}>Muscles Worked</Text>
            <View style={styles.muscleTagsContainer}>
              {selectedMuscleGroups.map((mg) => (
                <View key={mg} style={styles.muscleTag}>
                  <Text style={styles.muscleTagText}>
                    {MUSCLE_GROUP_DISPLAY[mg]?.name || mg}
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {/* Workout Type Badge */}
        <Animated.View style={[styles.typeBadge, { opacity: fadeAnim }]}>
          <Ionicons name="flash" size={20} color="#121212" />
          <Text style={styles.typeText}>{selectedWorkoutType.toUpperCase()}</Text>
        </Animated.View>

        {/* Total Coins Balance */}
        {syncComplete && user && (
          <Animated.View style={[styles.balanceCard, { opacity: fadeAnim }]}>
            <Text style={styles.balanceLabel}>Total FitCoins Balance</Text>
            <View style={styles.balanceRow}>
              <Ionicons name="wallet" size={22} color="#FFD700" />
              <Text style={styles.balanceValue}>{user.fit_coins + coinsEarned}</Text>
            </View>
          </Animated.View>
        )}
      </ScrollView>

      {/* Share & Home Buttons */}
      <Animated.View style={[styles.buttonContainer, { opacity: fadeAnim }]}>
        {user && (
          <TouchableOpacity style={styles.shareButton} onPress={() => setShowShareModal(true)}>
            <Ionicons name="share-social" size={22} color="#FFFFFF" />
            <Text style={styles.shareButtonText}>Share to Community</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.homeButton} onPress={handleGoHome}>
          <Ionicons name="home" size={24} color="#121212" />
          <Text style={styles.homeButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Share Workout Modal */}
      <ShareWorkoutModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        workout={currentWorkout}
        muscleGroups={selectedMuscleGroups}
        workoutType={selectedWorkoutType}
        duration={selectedDuration}
        intensity={selectedIntensity}
        caloriesBurned={caloriesBurned}
        coinsEarned={coinsEarned}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  confettiContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    overflow: 'hidden',
  },
  confetti: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20,
  },
  trophyContainer: {
    marginBottom: 24,
  },
  trophyCircle: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFE66D',
    shadowColor: '#FFE66D',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  congratsText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  motivationText: {
    fontSize: 15,
    color: '#666',
  },
  // Reward Card - Main calorie/coin display
  rewardCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  rewardIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#2D1515',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  rewardInfo: {
    flex: 1,
  },
  rewardValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  rewardLabel: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },
  rewardDivider: {
    height: 1,
    backgroundColor: '#2D2D2D',
    marginVertical: 8,
  },
  streakBonusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
  },
  streakBonusText: {
    color: '#FFE66D',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  // Syncing state
  syncingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 16,
    width: '100%',
    justifyContent: 'center',
  },
  syncingText: {
    color: '#666',
    fontSize: 14,
    marginLeft: 10,
  },
  // Stats
  statsCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#2D2D2D',
  },
  statValue: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 6,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 4,
  },
  // Muscles
  musclesCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    marginBottom: 16,
  },
  musclesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4ECDC4',
    marginBottom: 12,
  },
  muscleTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  muscleTag: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  muscleTagText: {
    color: '#CCCCCC',
    fontSize: 13,
  },
  // Type badge
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 16,
  },
  typeText: {
    color: '#121212',
    fontWeight: 'bold',
    marginLeft: 8,
    fontSize: 14,
  },
  // Balance card
  balanceCard: {
    backgroundColor: '#1A1A2E',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD70033',
  },
  balanceLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    marginLeft: 10,
  },
  // Button
  buttonContainer: {
    padding: 20,
    gap: 10,
  },
  shareButton: {
    backgroundColor: '#1E1E1E',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4ECDC4',
    gap: 10,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  homeButton: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
  },
  homeButtonText: {
    color: '#121212',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
});
