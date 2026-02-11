import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWeeklyPlanStore } from '../src/store/weeklyPlanStore';
import { useProfileStore } from '../src/store/profileStore';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 80;

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Macro colors
const MACRO_COLORS = {
  protein: '#FF6B6B',
  carbs: '#4ECDC4',
  fats: '#FFE66D',
  fiber: '#95E1D3',
};

// Food suggestions by macro focus
const FOOD_SUGGESTIONS = {
  protein: {
    title: 'High Protein Foods',
    foods: ['Chicken breast', 'Greek yogurt', 'Eggs', 'Salmon', 'Cottage cheese', 'Lean beef', 'Tofu', 'Lentils'],
  },
  carbs: {
    title: 'Quality Carb Sources',
    foods: ['Brown rice', 'Oatmeal', 'Sweet potato', 'Quinoa', 'Whole grain bread', 'Fruits', 'Legumes', 'Vegetables'],
  },
  fats: {
    title: 'Healthy Fat Sources',
    foods: ['Avocado', 'Nuts', 'Olive oil', 'Fatty fish', 'Chia seeds', 'Dark chocolate', 'Eggs', 'Coconut'],
  },
};

// Meal timing suggestions
const MEAL_TIMING = {
  preworkout: {
    title: 'Pre-Workout (1-2 hrs before)',
    tips: ['Complex carbs for sustained energy', 'Moderate protein', 'Low fat for easy digestion'],
  },
  postworkout: {
    title: 'Post-Workout (within 1 hr)',
    tips: ['Fast-digesting protein', 'Simple carbs to replenish glycogen', 'Stay hydrated'],
  },
  restday: {
    title: 'Rest Day Nutrition',
    tips: ['Slightly lower carbs', 'Maintain protein intake', 'Focus on nutrient-dense foods'],
  },
};

export default function MealPlan() {
  const { currentPlan, getWeeklyMacros, getDayMacros } = useWeeklyPlanStore();
  const { profile, loadProfile } = useProfileStore();

  useEffect(() => {
    loadProfile();
  }, []);

  const userWeight = profile.weight || 70;
  const userGoal = profile.fitnessGoal || 'maintain';

  const weeklyMacros = useMemo(() => {
    if (!currentPlan) return [];
    return getWeeklyMacros(userWeight, userGoal);
  }, [currentPlan, userWeight, userGoal]);

  const weeklyTotals = useMemo(() => {
    return weeklyMacros.reduce(
      (acc, day) => ({
        calories: acc.calories + day.calories,
        protein: acc.protein + day.protein,
        carbs: acc.carbs + day.carbs,
        fats: acc.fats + day.fats,
        water: acc.water + day.water,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0, water: 0 }
    );
  }, [weeklyMacros]);

  const dailyAverage = useMemo(() => ({
    calories: Math.round(weeklyTotals.calories / 7),
    protein: Math.round(weeklyTotals.protein / 7),
    carbs: Math.round(weeklyTotals.carbs / 7),
    fats: Math.round(weeklyTotals.fats / 7),
    water: Math.round((weeklyTotals.water / 7) * 10) / 10,
  }), [weeklyTotals]);

  if (!currentPlan) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Meal Plan</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="nutrition-outline" size={64} color="#2D2D2D" />
          <Text style={styles.emptyText}>No workout plan created</Text>
          <Text style={styles.emptyHint}>Create a weekly plan first to get meal recommendations</Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => router.push('/weekly-planner' as any)}
          >
            <Text style={styles.createButtonText}>Create Weekly Plan</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const getMacroBar = (value: number, max: number, color: string) => {
    const percentage = Math.min((value / max) * 100, 100);
    return (
      <View style={styles.macroBarContainer}>
        <View style={[styles.macroBar, { width: `${percentage}%`, backgroundColor: color }]} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Meal Plan</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Weekly Overview Card */}
        <View style={styles.overviewCard}>
          <Text style={styles.cardTitle}>Weekly Macro Overview</Text>
          <Text style={styles.cardSubtitle}>Based on your {profile.fitnessGoal?.replace('_', ' ') || 'fitness'} goal</Text>

          <View style={styles.dailyAverageSection}>
            <Text style={styles.averageLabel}>Daily Average</Text>
            <View style={styles.averageStats}>
              <View style={styles.averageStat}>
                <Text style={styles.averageValue}>{dailyAverage.calories}</Text>
                <Text style={styles.averageUnit}>kcal</Text>
              </View>
              <View style={styles.macroBreakdown}>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: MACRO_COLORS.protein }]} />
                  <Text style={styles.macroValue}>{dailyAverage.protein}g</Text>
                  <Text style={styles.macroLabel}>Protein</Text>
                </View>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: MACRO_COLORS.carbs }]} />
                  <Text style={styles.macroValue}>{dailyAverage.carbs}g</Text>
                  <Text style={styles.macroLabel}>Carbs</Text>
                </View>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: MACRO_COLORS.fats }]} />
                  <Text style={styles.macroValue}>{dailyAverage.fats}g</Text>
                  <Text style={styles.macroLabel}>Fats</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.hydrationSection}>
            <Ionicons name="water" size={20} color="#5DADE2" />
            <Text style={styles.hydrationText}>Target: {dailyAverage.water}L water daily</Text>
          </View>
        </View>

        {/* Daily Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Daily Breakdown</Text>
          
          {weeklyMacros.map((macros, index) => {
            const day = currentPlan.days[index];
            const isRestDay = day.isRestDay;
            
            return (
              <View key={index} style={styles.dayCard}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayName}>{FULL_DAY_NAMES[index]}</Text>
                  {isRestDay ? (
                    <View style={styles.restBadge}>
                      <Text style={styles.restBadgeText}>Rest Day</Text>
                    </View>
                  ) : (
                    <View style={[styles.workoutBadge, { backgroundColor: '#4ECDC4' }]}>
                      <Text style={styles.workoutBadgeText}>{day.workoutType.toUpperCase()}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.dayCalories}>
                  <Ionicons name="flame" size={20} color="#FF6B6B" />
                  <Text style={styles.dayCaloriesValue}>{macros.calories}</Text>
                  <Text style={styles.dayCaloriesUnit}>kcal</Text>
                </View>

                <View style={styles.dayMacros}>
                  <View style={styles.dayMacroRow}>
                    <Text style={styles.dayMacroLabel}>Protein</Text>
                    {getMacroBar(macros.protein, 200, MACRO_COLORS.protein)}
                    <Text style={[styles.dayMacroValue, { color: MACRO_COLORS.protein }]}>
                      {macros.protein}g
                    </Text>
                  </View>
                  <View style={styles.dayMacroRow}>
                    <Text style={styles.dayMacroLabel}>Carbs</Text>
                    {getMacroBar(macros.carbs, 400, MACRO_COLORS.carbs)}
                    <Text style={[styles.dayMacroValue, { color: MACRO_COLORS.carbs }]}>
                      {macros.carbs}g
                    </Text>
                  </View>
                  <View style={styles.dayMacroRow}>
                    <Text style={styles.dayMacroLabel}>Fats</Text>
                    {getMacroBar(macros.fats, 150, MACRO_COLORS.fats)}
                    <Text style={[styles.dayMacroValue, { color: MACRO_COLORS.fats }]}>
                      {macros.fats}g
                    </Text>
                  </View>
                </View>

                <View style={styles.dayExtras}>
                  <View style={styles.dayExtra}>
                    <Ionicons name="leaf" size={14} color={MACRO_COLORS.fiber} />
                    <Text style={styles.dayExtraText}>{macros.fiber}g fiber</Text>
                  </View>
                  <View style={styles.dayExtra}>
                    <Ionicons name="water" size={14} color="#5DADE2" />
                    <Text style={styles.dayExtraText}>{macros.water}L water</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Food Suggestions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recommended Foods</Text>
          
          {Object.entries(FOOD_SUGGESTIONS).map(([key, data]) => (
            <View key={key} style={styles.foodSection}>
              <View style={styles.foodHeader}>
                <View style={[styles.foodDot, { backgroundColor: MACRO_COLORS[key as keyof typeof MACRO_COLORS] }]} />
                <Text style={styles.foodTitle}>{data.title}</Text>
              </View>
              <View style={styles.foodGrid}>
                {data.foods.map((food, index) => (
                  <View key={index} style={styles.foodChip}>
                    <Text style={styles.foodChipText}>{food}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>

        {/* Meal Timing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Meal Timing Tips</Text>
          
          {Object.entries(MEAL_TIMING).map(([key, data]) => (
            <View key={key} style={styles.timingCard}>
              <Text style={styles.timingTitle}>{data.title}</Text>
              {data.tips.map((tip, index) => (
                <View key={index} style={styles.tipRow}>
                  <Ionicons name="checkmark-circle" size={16} color="#4ECDC4" />
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        {/* Goal-Based Advice */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Advice for Your Goal</Text>
          <View style={styles.adviceCard}>
            <Ionicons 
              name={
                userGoal === 'lose_weight' ? 'trending-down' :
                userGoal === 'build_muscle' ? 'barbell' :
                userGoal === 'improve_endurance' ? 'heart' : 'shield-checkmark'
              } 
              size={32} 
              color="#4ECDC4" 
            />
            <Text style={styles.adviceTitle}>
              {userGoal === 'lose_weight' ? 'Weight Loss' :
               userGoal === 'build_muscle' ? 'Muscle Building' :
               userGoal === 'improve_endurance' ? 'Endurance' : 'Maintenance'}
            </Text>
            <View style={styles.adviceTips}>
              {userGoal === 'lose_weight' && (
                <>
                  <Text style={styles.adviceTip}>• Maintain a 500 calorie deficit</Text>
                  <Text style={styles.adviceTip}>• Keep protein high to preserve muscle</Text>
                  <Text style={styles.adviceTip}>• Prioritize fiber for satiety</Text>
                  <Text style={styles.adviceTip}>• Drink water before meals</Text>
                </>
              )}
              {userGoal === 'build_muscle' && (
                <>
                  <Text style={styles.adviceTip}>• Slight calorie surplus (300-500 kcal)</Text>
                  <Text style={styles.adviceTip}>• 1.6-2.2g protein per kg bodyweight</Text>
                  <Text style={styles.adviceTip}>• Time carbs around workouts</Text>
                  <Text style={styles.adviceTip}>• Don&apos;t fear healthy fats</Text>
                </>
              )}
              {userGoal === 'improve_endurance' && (
                <>
                  <Text style={styles.adviceTip}>• Higher carb intake for energy</Text>
                  <Text style={styles.adviceTip}>• Adequate protein for recovery</Text>
                  <Text style={styles.adviceTip}>• Focus on nutrient timing</Text>
                  <Text style={styles.adviceTip}>• Electrolyte replenishment</Text>
                </>
              )}
              {userGoal === 'maintain' && (
                <>
                  <Text style={styles.adviceTip}>• Match calories to expenditure</Text>
                  <Text style={styles.adviceTip}>• Balanced macronutrient intake</Text>
                  <Text style={styles.adviceTip}>• Focus on food quality</Text>
                  <Text style={styles.adviceTip}>• Consistent meal timing</Text>
                </>
              )}
            </View>
          </View>
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimer}>
          <Ionicons name="information-circle" size={16} color="#666" />
          <Text style={styles.disclaimerText}>
            These are general recommendations. Consult a nutritionist for personalized advice.
          </Text>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyHint: {
    color: '#666',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  createButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  createButtonText: {
    color: '#121212',
    fontWeight: 'bold',
  },
  overviewCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  cardSubtitle: {
    color: '#666',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  dailyAverageSection: {
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
    paddingTop: 16,
  },
  averageLabel: {
    color: '#95A5A6',
    fontSize: 12,
    marginBottom: 12,
  },
  averageStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  averageStat: {
    marginRight: 24,
  },
  averageValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  averageUnit: {
    color: '#666',
    fontSize: 14,
  },
  macroBreakdown: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  macroValue: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  macroLabel: {
    color: '#666',
    fontSize: 11,
  },
  hydrationSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2A3A',
    padding: 12,
    borderRadius: 10,
    marginTop: 16,
  },
  hydrationText: {
    color: '#5DADE2',
    marginLeft: 10,
    fontSize: 14,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  dayCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dayName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  restBadge: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  restBadgeText: {
    color: '#666',
    fontSize: 12,
  },
  workoutBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  workoutBadgeText: {
    color: '#121212',
    fontSize: 12,
    fontWeight: 'bold',
  },
  dayCalories: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  dayCaloriesValue: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  dayCaloriesUnit: {
    color: '#666',
    fontSize: 14,
    marginLeft: 4,
  },
  dayMacros: {
    gap: 8,
  },
  dayMacroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayMacroLabel: {
    color: '#95A5A6',
    width: 55,
    fontSize: 12,
  },
  macroBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#2D2D2D',
    borderRadius: 4,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  macroBar: {
    height: '100%',
    borderRadius: 4,
  },
  dayMacroValue: {
    width: 45,
    textAlign: 'right',
    fontWeight: '600',
    fontSize: 13,
  },
  dayExtras: {
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
    gap: 20,
  },
  dayExtra: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayExtraText: {
    color: '#95A5A6',
    fontSize: 12,
    marginLeft: 6,
  },
  foodSection: {
    marginBottom: 16,
  },
  foodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  foodDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  foodTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  foodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  foodChip: {
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  foodChipText: {
    color: '#CCCCCC',
    fontSize: 13,
  },
  timingCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  timingTitle: {
    color: '#4ECDC4',
    fontWeight: '600',
    marginBottom: 10,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  tipText: {
    color: '#CCCCCC',
    fontSize: 13,
    marginLeft: 8,
    flex: 1,
  },
  adviceCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  adviceTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 16,
  },
  adviceTips: {
    alignSelf: 'stretch',
  },
  adviceTip: {
    color: '#CCCCCC',
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#1A1A1A',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  disclaimerText: {
    color: '#666',
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },
  bottomSpacer: {
    height: 40,
  },
});
