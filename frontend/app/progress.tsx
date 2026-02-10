import React, { useEffect, useState, useMemo } from 'react';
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
import { useWorkoutStore } from '../src/store/workoutStore';
import { useProfileStore } from '../src/store/profileStore';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { MUSCLE_GROUP_DISPLAY, WorkoutType } from '../src/data/exerciseDatabase';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 64;

type TimeRange = 'week' | 'month' | 'year';

const WORKOUT_COLORS: Record<WorkoutType, string> = {
  hiit: '#FF6B6B',
  cardio: '#4ECDC4',
  power: '#FFE66D',
  strength: '#95E1D3',
  mobility: '#DDA0DD',
};

export default function Progress() {
  const { workoutHistory, loadHistory } = useWorkoutStore();
  const { profile, weightHistory, loadWeightHistory, getCaloriesBurned } = useProfileStore();
  const [timeRange, setTimeRange] = useState<TimeRange>('week');

  useEffect(() => {
    loadHistory();
    loadWeightHistory();
  }, []);

  // Filter workouts by time range
  const filteredWorkouts = useMemo(() => {
    const now = new Date();
    let startDate = new Date();
    
    switch (timeRange) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }
    
    return workoutHistory.filter(w => new Date(w.date) >= startDate);
  }, [workoutHistory, timeRange]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalWorkouts = filteredWorkouts.length;
    const totalMinutes = filteredWorkouts.reduce((sum, w) => sum + w.duration, 0);
    const totalCalories = filteredWorkouts.reduce((sum, w) => {
      return sum + getCaloriesBurned(w.workoutType, w.duration, 'intermediate');
    }, 0);
    
    // Workout type distribution
    const typeDistribution: Record<WorkoutType, number> = {
      hiit: 0, cardio: 0, power: 0, strength: 0, mobility: 0
    };
    filteredWorkouts.forEach(w => {
      typeDistribution[w.workoutType]++;
    });
    
    // Muscle group frequency
    const muscleFrequency: Record<string, number> = {};
    filteredWorkouts.forEach(w => {
      w.muscleGroups.forEach(mg => {
        muscleFrequency[mg] = (muscleFrequency[mg] || 0) + 1;
      });
    });
    
    // Sort muscles by frequency
    const topMuscles = Object.entries(muscleFrequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    
    return { totalWorkouts, totalMinutes, totalCalories, typeDistribution, topMuscles };
  }, [filteredWorkouts]);

  // Prepare workout frequency chart data
  const workoutChartData = useMemo(() => {
    const data: { value: number; label: string; frontColor: string }[] = [];
    const now = new Date();
    
    if (timeRange === 'week') {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toDateString();
        const count = filteredWorkouts.filter(w => 
          new Date(w.date).toDateString() === dateStr
        ).length;
        
        data.push({
          value: count,
          label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()],
          frontColor: count > 0 ? '#4ECDC4' : '#2D2D2D',
        });
      }
    } else if (timeRange === 'month') {
      // Last 4 weeks
      for (let i = 3; i >= 0; i--) {
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - (i * 7) - 6);
        const weekEnd = new Date(now);
        weekEnd.setDate(weekEnd.getDate() - (i * 7));
        
        const count = filteredWorkouts.filter(w => {
          const d = new Date(w.date);
          return d >= weekStart && d <= weekEnd;
        }).length;
        
        data.push({
          value: count,
          label: `W${4 - i}`,
          frontColor: count > 0 ? '#4ECDC4' : '#2D2D2D',
        });
      }
    } else {
      // Last 12 months
      for (let i = 11; i >= 0; i--) {
        const monthDate = new Date(now);
        monthDate.setMonth(monthDate.getMonth() - i);
        const month = monthDate.getMonth();
        const year = monthDate.getFullYear();
        
        const count = filteredWorkouts.filter(w => {
          const d = new Date(w.date);
          return d.getMonth() === month && d.getFullYear() === year;
        }).length;
        
        const monthNames = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
        data.push({
          value: count,
          label: monthNames[month],
          frontColor: count > 0 ? '#4ECDC4' : '#2D2D2D',
        });
      }
    }
    
    return data;
  }, [filteredWorkouts, timeRange]);

  // Weight history chart data
  const weightChartData = useMemo(() => {
    if (weightHistory.length === 0) return [];
    
    const sortedHistory = [...weightHistory]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-10); // Last 10 entries
    
    return sortedHistory.map((entry, index) => ({
      value: entry.weight,
      label: index === 0 || index === sortedHistory.length - 1 
        ? new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : '',
      dataPointText: entry.weight.toString(),
    }));
  }, [weightHistory]);

  // Workout type pie chart data
  const typeChartData = useMemo(() => {
    return Object.entries(stats.typeDistribution)
      .filter(([_, count]) => count > 0)
      .map(([type, count]) => ({
        value: count,
        color: WORKOUT_COLORS[type as WorkoutType],
        text: type.toUpperCase(),
      }));
  }, [stats.typeDistribution]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Progress</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Time Range Selector */}
        <View style={styles.timeRangeContainer}>
          {(['week', 'month', 'year'] as TimeRange[]).map((range) => (
            <TouchableOpacity
              key={range}
              style={[
                styles.timeRangeButton,
                timeRange === range && styles.timeRangeButtonActive,
              ]}
              onPress={() => setTimeRange(range)}
            >
              <Text
                style={[
                  styles.timeRangeText,
                  timeRange === range && styles.timeRangeTextActive,
                ]}
              >
                {range.charAt(0).toUpperCase() + range.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary Stats */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="fitness" size={28} color="#4ECDC4" />
            <Text style={styles.statValue}>{stats.totalWorkouts}</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="time" size={28} color="#FFE66D" />
            <Text style={styles.statValue}>{stats.totalMinutes}</Text>
            <Text style={styles.statLabel}>Minutes</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="flame" size={28} color="#FF6B6B" />
            <Text style={styles.statValue}>{stats.totalCalories}</Text>
            <Text style={styles.statLabel}>Calories</Text>
          </View>
        </View>

        {/* Workout Frequency Chart */}
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Workout Frequency</Text>
          {workoutChartData.length > 0 ? (
            <View style={styles.chartContainer}>
              <BarChart
                data={workoutChartData}
                width={CHART_WIDTH}
                height={150}
                barWidth={timeRange === 'year' ? 16 : 28}
                spacing={timeRange === 'year' ? 8 : 16}
                barBorderRadius={4}
                noOfSections={4}
                yAxisThickness={0}
                xAxisThickness={1}
                xAxisColor="#2D2D2D"
                yAxisTextStyle={{ color: '#666', fontSize: 10 }}
                xAxisLabelTextStyle={{ color: '#666', fontSize: 10 }}
                hideRules
                isAnimated
              />
            </View>
          ) : (
            <View style={styles.emptyChart}>
              <Ionicons name="bar-chart-outline" size={48} color="#2D2D2D" />
              <Text style={styles.emptyText}>No workout data yet</Text>
            </View>
          )}
        </View>

        {/* Weight Progress */}
        {weightChartData.length > 0 && (
          <View style={styles.chartSection}>
            <Text style={styles.chartTitle}>Weight Progress</Text>
            <View style={styles.chartContainer}>
              <LineChart
                data={weightChartData}
                width={CHART_WIDTH}
                height={150}
                color="#4ECDC4"
                thickness={3}
                dataPointsColor="#4ECDC4"
                dataPointsRadius={5}
                noOfSections={4}
                yAxisThickness={0}
                xAxisThickness={1}
                xAxisColor="#2D2D2D"
                yAxisTextStyle={{ color: '#666', fontSize: 10 }}
                xAxisLabelTextStyle={{ color: '#666', fontSize: 10 }}
                hideRules
                curved
                isAnimated
                startFillColor="rgba(78, 205, 196, 0.3)"
                endFillColor="rgba(78, 205, 196, 0.0)"
                areaChart
              />
            </View>
          </View>
        )}

        {/* Workout Type Distribution */}
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Workout Types</Text>
          {typeChartData.length > 0 ? (
            <View style={styles.typeDistribution}>
              {Object.entries(stats.typeDistribution).map(([type, count]) => (
                <View key={type} style={styles.typeRow}>
                  <View style={styles.typeInfo}>
                    <View style={[styles.typeDot, { backgroundColor: WORKOUT_COLORS[type as WorkoutType] }]} />
                    <Text style={styles.typeName}>{type.toUpperCase()}</Text>
                  </View>
                  <View style={styles.typeBarContainer}>
                    <View 
                      style={[
                        styles.typeBar, 
                        { 
                          width: `${stats.totalWorkouts > 0 ? (count / stats.totalWorkouts) * 100 : 0}%`,
                          backgroundColor: WORKOUT_COLORS[type as WorkoutType],
                        }
                      ]} 
                    />
                  </View>
                  <Text style={styles.typeCount}>{count}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyChart}>
              <Ionicons name="pie-chart-outline" size={48} color="#2D2D2D" />
              <Text style={styles.emptyText}>No workout data yet</Text>
            </View>
          )}
        </View>

        {/* Top Muscle Groups */}
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Most Trained Muscles</Text>
          {stats.topMuscles.length > 0 ? (
            <View style={styles.muscleList}>
              {stats.topMuscles.map(([muscle, count], index) => (
                <View key={muscle} style={styles.muscleRow}>
                  <View style={styles.muscleRank}>
                    <Text style={styles.muscleRankText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.muscleName}>
                    {MUSCLE_GROUP_DISPLAY[muscle as keyof typeof MUSCLE_GROUP_DISPLAY]?.name || muscle}
                  </Text>
                  <View style={styles.muscleBarContainer}>
                    <View 
                      style={[
                        styles.muscleBar, 
                        { 
                          width: `${(count / stats.topMuscles[0][1]) * 100}%`,
                        }
                      ]} 
                    />
                  </View>
                  <Text style={styles.muscleCount}>{count}x</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyChart}>
              <Ionicons name="body-outline" size={48} color="#2D2D2D" />
              <Text style={styles.emptyText}>No muscle data yet</Text>
            </View>
          )}
        </View>

        {/* Streak Info */}
        <View style={styles.streakCard}>
          <Ionicons name="flame" size={32} color="#FF6B6B" />
          <View style={styles.streakInfo}>
            <Text style={styles.streakTitle}>Current Streak</Text>
            <Text style={styles.streakValue}>
              {calculateStreak(workoutHistory)} days
            </Text>
          </View>
          <Ionicons name="trophy" size={24} color="#FFE66D" />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

// Helper function to calculate streak
function calculateStreak(workoutHistory: any[]): number {
  if (workoutHistory.length === 0) return 0;
  
  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get unique workout dates
  const workoutDates = new Set(
    workoutHistory.map(w => new Date(w.date).toDateString())
  );
  
  // Check consecutive days
  for (let i = 0; i <= 365; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(checkDate.getDate() - i);
    
    if (workoutDates.has(checkDate.toDateString())) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  
  return streak;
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
  timeRangeContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  timeRangeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  timeRangeButtonActive: {
    backgroundColor: '#4ECDC4',
  },
  timeRangeText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 14,
  },
  timeRangeTextActive: {
    color: '#121212',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  chartSection: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: 'center',
  },
  emptyChart: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    color: '#666',
    marginTop: 12,
    fontSize: 14,
  },
  typeDistribution: {
    gap: 12,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 80,
  },
  typeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  typeName: {
    color: '#CCCCCC',
    fontSize: 11,
  },
  typeBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#2D2D2D',
    borderRadius: 4,
    marginHorizontal: 12,
    overflow: 'hidden',
  },
  typeBar: {
    height: '100%',
    borderRadius: 4,
  },
  typeCount: {
    color: '#FFFFFF',
    fontWeight: '600',
    width: 30,
    textAlign: 'right',
  },
  muscleList: {
    gap: 12,
  },
  muscleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  muscleRank: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4ECDC4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  muscleRankText: {
    color: '#121212',
    fontWeight: 'bold',
    fontSize: 12,
  },
  muscleName: {
    color: '#CCCCCC',
    width: 90,
    fontSize: 13,
  },
  muscleBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#2D2D2D',
    borderRadius: 4,
    marginHorizontal: 12,
    overflow: 'hidden',
  },
  muscleBar: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#95E1D3',
  },
  muscleCount: {
    color: '#FFFFFF',
    fontWeight: '600',
    width: 30,
    textAlign: 'right',
  },
  streakCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FF6B6B',
  },
  streakInfo: {
    flex: 1,
    marginLeft: 16,
  },
  streakTitle: {
    color: '#666',
    fontSize: 13,
  },
  streakValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  bottomSpacer: {
    height: 40,
  },
});
