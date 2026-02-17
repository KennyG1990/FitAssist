import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { MUSCLE_GROUP_DISPLAY, Exercise, MuscleGroup, WorkoutType } from '../data/exerciseDatabase';
import { GeneratedWorkout } from '../store/workoutStore';
import { useThemeStore } from '../store/themeStore';

interface ShareWorkoutModalProps {
  visible: boolean;
  onClose: () => void;
  workout: GeneratedWorkout | null;
  muscleGroups: MuscleGroup[];
  workoutType: WorkoutType;
  duration: number;
  intensity: string;
  caloriesBurned?: number;
  coinsEarned?: number;
  // For sharing from history (flat exercise list)
  exercises?: Exercise[];
}

const WORKOUT_EMOJIS: Record<string, string> = {
  hiit: '\u{1F525}', // fire
  cardio: '\u{1F3C3}', // runner
  power: '\u{1F4A5}', // collision
  strength: '\u{1F3CB}', // weight lifter
  mobility: '\u{1F9D8}', // yoga
  interval: '\u{26A1}', // lightning
};

function generateHashtags(
  workoutType: WorkoutType,
  muscleGroups: MuscleGroup[],
  intensity: string,
  duration: number
): string[] {
  const tags: string[] = ['#FitAssist', '#WorkoutComplete'];

  // Workout type tags
  const typeTag = `#${workoutType.charAt(0).toUpperCase() + workoutType.slice(1)}`;
  tags.push(typeTag);

  // Intensity
  tags.push(`#${intensity.charAt(0).toUpperCase() + intensity.slice(1)}`);

  // Duration category
  if (duration <= 20) tags.push('#QuickWorkout');
  else if (duration >= 45) tags.push('#BeastMode');

  // Muscle group tags (top 3)
  const muscleNames = muscleGroups.slice(0, 3).map((mg) => {
    const display = MUSCLE_GROUP_DISPLAY[mg];
    if (!display) return '';
    return `#${display.name.replace(/\s+/g, '')}`;
  }).filter(Boolean);
  tags.push(...muscleNames);

  // Fun tags based on context
  if (workoutType === 'hiit') tags.push('#HIIT', '#SweatSession');
  if (workoutType === 'strength') tags.push('#GainsTrain', '#LiftHeavy');
  if (workoutType === 'cardio') tags.push('#CardioDay', '#KeepMoving');
  if (muscleGroups.includes('chest')) tags.push('#ChestDay');
  if (muscleGroups.includes('quads') || muscleGroups.includes('hamstrings') || muscleGroups.includes('glutes'))
    tags.push('#LegDay');

  // Deduplicate
  return [...new Set(tags)];
}

export default function ShareWorkoutModal({
  visible,
  onClose,
  workout,
  muscleGroups,
  workoutType,
  duration,
  intensity,
  caloriesBurned,
  coinsEarned,
  exercises,
}: ShareWorkoutModalProps) {
  const { user, getToken } = useAuth();
  const { colors } = useThemeStore();
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const suggestedTags = useMemo(
    () => generateHashtags(workoutType, muscleGroups, intensity, duration),
    [workoutType, muscleGroups, intensity, duration]
  );

  // Initialize selected tags on open
  React.useEffect(() => {
    if (visible) {
      setSelectedTags(suggestedTags.slice(0, 5));
      setCaption('');
    }
  }, [visible]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const allExercises = workout
    ? [...workout.warmup, ...workout.main, ...workout.cooldown]
    : exercises || [];

  const handleShare = async () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to share workouts.');
      return;
    }

    setLoading(true);
    const token = await getToken();

    // Build the post content
    const emoji = WORKOUT_EMOJIS[workoutType] || '\u{1F4AA}';
    const exerciseNames = workout
      ? workout.main.map((ex) => `  \u{2022} ${ex.name}`).join('\n')
      : (exercises || []).map((ex) => `  \u{2022} ${ex.name}`).join('\n');

    const muscleNames = muscleGroups
      .map((mg) => MUSCLE_GROUP_DISPLAY[mg]?.name || mg)
      .join(', ');

    let postContent = `${emoji} ${duration}min ${workoutType.toUpperCase()} Workout ${emoji}\n`;
    postContent += `\u{1F4AA} Muscles: ${muscleNames}\n`;
    postContent += `\u{1F4CA} Intensity: ${intensity.charAt(0).toUpperCase() + intensity.slice(1)}\n`;
    if (caloriesBurned) postContent += `\u{1F525} Calories: ~${caloriesBurned} cal\n`;
    if (coinsEarned) postContent += `\u{1FA99} Earned: +${coinsEarned} FitCoins\n`;
    postContent += `\n\u{1F3CB} Exercises:\n${exerciseNames}\n`;
    if (caption.trim()) postContent += `\n${caption.trim()}\n`;
    postContent += `\n${selectedTags.join(' ')}`;

    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/social/posts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: postContent,
          type: 'workout_share',
        }),
      });

      if (res.ok) {
        Alert.alert('Shared!', 'Your workout has been posted to the community!');
        onClose();
      } else {
        Alert.alert('Error', 'Failed to share. Please try again.');
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Share Workout</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Workout Visual Card */}
            <View style={[styles.workoutCard, { backgroundColor: colors.surface }]}>
              <View style={styles.cardHeader}>
                <View style={[styles.typeChip, { backgroundColor: colors.accent }]}>
                  <Text style={styles.typeChipText}>{workoutType.toUpperCase()}</Text>
                </View>
                <Text style={[styles.cardDuration, { color: colors.textMuted }]}>{duration} min</Text>
              </View>

              {/* Stats Row */}
              <View style={styles.cardStats}>
                {caloriesBurned ? (
                  <View style={styles.cardStatItem}>
                    <Ionicons name="flame" size={18} color={colors.danger} />
                    <Text style={[styles.cardStatValue, { color: colors.text }]}>{caloriesBurned}</Text>
                    <Text style={[styles.cardStatLabel, { color: colors.textMuted }]}>cal</Text>
                  </View>
                ) : null}
                <View style={styles.cardStatItem}>
                  <Ionicons name="barbell" size={18} color={colors.accent} />
                  <Text style={[styles.cardStatValue, { color: colors.text }]}>{allExercises.length}</Text>
                  <Text style={[styles.cardStatLabel, { color: colors.textMuted }]}>exercises</Text>
                </View>
                {coinsEarned ? (
                  <View style={styles.cardStatItem}>
                    <Ionicons name="cash" size={18} color={colors.coin} />
                    <Text style={[styles.cardStatValue, { color: colors.text }]}>+{coinsEarned}</Text>
                    <Text style={[styles.cardStatLabel, { color: colors.textMuted }]}>coins</Text>
                  </View>
                ) : null}
              </View>

              {/* Muscle Groups */}
              <View style={styles.muscleRow}>
                {muscleGroups.slice(0, 5).map((mg) => (
                  <View key={mg} style={[styles.muscleChip, { backgroundColor: colors.surfaceLight }]}>
                    <Text style={[styles.muscleChipText, { color: colors.textSecondary }]}>
                      {MUSCLE_GROUP_DISPLAY[mg]?.name || mg}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Exercise List */}
              <View style={styles.exerciseSection}>
                {workout ? (
                  <>
                    <Text style={[styles.phaseLabel, { color: colors.warning }]}>Warm Up</Text>
                    {workout.warmup.map((ex, i) => (
                      <Text key={`w-${i}`} style={[styles.exerciseName, { color: colors.textSecondary }]}>
                        {ex.name}
                      </Text>
                    ))}
                    <Text style={[styles.phaseLabel, { color: colors.accent }]}>Main Workout</Text>
                    {workout.main.map((ex, i) => (
                      <Text key={`m-${i}`} style={[styles.exerciseName, { color: colors.textSecondary }]}>
                        {ex.name}
                      </Text>
                    ))}
                    <Text style={[styles.phaseLabel, { color: '#5DADE2' }]}>Cool Down</Text>
                    {workout.cooldown.map((ex, i) => (
                      <Text key={`c-${i}`} style={[styles.exerciseName, { color: colors.textSecondary }]}>
                        {ex.name}
                      </Text>
                    ))}
                  </>
                ) : exercises && exercises.length > 0 ? (
                  <>
                    <Text style={[styles.phaseLabel, { color: colors.accent }]}>Exercises</Text>
                    {exercises.map((ex, i) => (
                      <Text key={`e-${i}`} style={[styles.exerciseName, { color: colors.textSecondary }]}>
                        {ex.name}
                      </Text>
                    ))}
                  </>
                ) : null}
              </View>
            </View>

            {/* Caption */}
            <View style={styles.captionSection}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Add a comment</Text>
              <TextInput
                style={[styles.captionInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                value={caption}
                onChangeText={setCaption}
                placeholder="How was your workout?"
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Hashtags */}
            <View style={styles.tagsSection}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Suggested Hashtags</Text>
              <View style={styles.tagsContainer}>
                {suggestedTags.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    style={[
                      styles.tagChip,
                      { borderColor: colors.border },
                      selectedTags.includes(tag) && { backgroundColor: colors.accent, borderColor: colors.accent },
                    ]}
                    onPress={() => toggleTag(tag)}
                  >
                    <Text
                      style={[
                        styles.tagText,
                        { color: colors.textMuted },
                        selectedTags.includes(tag) && { color: '#121212' },
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          {/* Share Button */}
          <TouchableOpacity
            style={[styles.shareButton, { backgroundColor: colors.accent }, loading && { opacity: 0.7 }]}
            onPress={handleShare}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#121212" />
            ) : (
              <>
                <Ionicons name="share-social" size={20} color="#121212" />
                <Text style={styles.shareButtonText}>Share to Community</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  scrollContent: {
    maxHeight: 500,
  },
  // Workout Visual Card
  workoutCard: {
    backgroundColor: '#121212',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  typeChip: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeChipText: {
    color: '#121212',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardDuration: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '600',
  },
  cardStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  cardStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardStatValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cardStatLabel: {
    color: '#666',
    fontSize: 12,
  },
  muscleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  muscleChip: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  muscleChipText: {
    color: '#CCCCCC',
    fontSize: 11,
  },
  exerciseSection: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  phaseLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9F43',
    marginTop: 8,
    marginBottom: 4,
  },
  exerciseName: {
    color: '#CCCCCC',
    fontSize: 13,
    paddingLeft: 12,
    paddingVertical: 2,
  },
  // Caption
  captionSection: {
    marginBottom: 16,
  },
  sectionLabel: {
    color: '#CCCCCC',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  captionInput: {
    backgroundColor: '#121212',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 15,
    minHeight: 70,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  // Tags
  tagsSection: {
    marginBottom: 16,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  tagChipSelected: {
    backgroundColor: '#1A2A2A',
    borderColor: '#4ECDC4',
  },
  tagText: {
    color: '#666',
    fontSize: 13,
  },
  tagTextSelected: {
    color: '#4ECDC4',
  },
  // Share
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4ECDC4',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
    marginTop: 8,
  },
  shareButtonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
