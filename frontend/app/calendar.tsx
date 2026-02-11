import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWeeklyPlanStore } from '../src/store/weeklyPlanStore';
import { useWorkoutStore } from '../src/store/workoutStore';
import { useProfileStore } from '../src/store/profileStore';

const WORKOUT_TYPE_COLORS: Record<string, string> = {
  hiit: '#FF6B6B',
  cardio: '#4ECDC4',
  power: '#FFE66D',
  strength: '#95E1D3',
  mobility: '#DDA0DD',
  interval: '#9B59B6',
};

export default function CalendarScreen() {
  const { currentPlan, getTodayDayIndex, isCurrentWeek, getDayMacros } = useWeeklyPlanStore();
  const { profile } = useProfileStore();
  const [selectedDate, setSelectedDate] = useState('');
  const [markedDates, setMarkedDates] = useState<any>({});
  const [currentMonth, setCurrentMonth] = useState('');

  const todayString = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!currentMonth) {
      setCurrentMonth(todayString);
      setSelectedDate(todayString);
    }
  }, []);

  const handleReturnToToday = () => {
    const today = new Date().toISOString().split('T')[0];
    setCurrentMonth(today);
    setSelectedDate(today);
    // Force re-render by updating key
    setMarkedDates({ ...markedDates });
  };

  useEffect(() => {
    if (currentPlan && isCurrentWeek()) {
      // Mark workout days on calendar
      const marked: any = {};
      
      currentPlan.days.forEach((day, index) => {
        const weekStart = new Date(currentPlan.weekStartDate);
        const dayDate = new Date(weekStart);
        dayDate.setDate(weekStart.getDate() + index);
        const dateString = dayDate.toISOString().split('T')[0];
        
        if (!day.isRestDay) {
          const color = day.workoutTypes && day.workoutTypes.length > 1
            ? '#9B59B6' // Purple for combo workouts
            : WORKOUT_TYPE_COLORS[day.workoutType] || '#4ECDC4';
          
          marked[dateString] = {
            marked: true,
            dotColor: color,
            selected: dateString === selectedDate,
            selectedColor: color,
          };
        } else {
          marked[dateString] = {
            marked: true,
            dotColor: '#666',
          };
        }
      });

      // Mark today
      const today = new Date().toISOString().split('T')[0];
      if (marked[today]) {
        marked[today].selected = true;
      } else {
        marked[today] = {
          selected: true,
          selectedColor: '#FFE66D',
        };
      }

      setMarkedDates(marked);
      setSelectedDate(today);
    }
  }, [currentPlan]);

  const handleDatePress = (day: DateData) => {
    setSelectedDate(day.dateString);
    
    if (!currentPlan || !isCurrentWeek()) {
      Alert.alert('No Plan', 'Create a weekly plan to schedule workouts!');
      return;
    }

    // Find which day of week this is
    const selectedDateObj = new Date(day.dateString + 'T00:00:00');
    const weekStart = new Date(currentPlan.weekStartDate);
    const diffTime = selectedDateObj.getTime() - weekStart.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays < 7) {
      const dayPlan = currentPlan.days[diffDays];
      
      if (dayPlan.isRestDay) {
        Alert.alert('Rest Day', 'This is a scheduled rest day. Recovery is important! 😊');
      } else {
        // Show workout details
        showWorkoutDetails(dayPlan, diffDays);
      }
    }
  };

  const showWorkoutDetails = (dayPlan: any, dayIndex: number) => {
    const typeNames = dayPlan.workoutTypes && dayPlan.workoutTypes.length > 1
      ? dayPlan.workoutTypes.join(' + ')
      : dayPlan.workoutType;

    // Get nutritional info
    const macros = getDayMacros(dayIndex, profile.weight || 70, profile.fitnessGoal || 'maintain');
    
    let dietTip = '';
    if (profile.dietaryPreference === 'vegan') dietTip = '\n🌱 Vegan: Remember protein sources!';
    else if (profile.dietaryPreference === 'vegetarian') dietTip = '\n🥚 Veggie: Eggs/Yogurt for protein.';
    else if (profile.dietaryPreference === 'pescatarian') dietTip = '\n🐟 Pesc: Fish for Omega-3s.';

    const nutritionInfo = `
🥗 Nutrition Target:
${macros.calories} kcal • ${macros.protein}g Protein • ${macros.carbs}g Carbs • ${macros.fats}g Fats${dietTip}`;

    Alert.alert(
      `Workout Details`,
      `Type: ${typeNames.toUpperCase()}
Intensity: ${dayPlan.intensity}
Duration: ${dayPlan.duration} min
Muscles: ${dayPlan.muscleGroups.length} groups${nutritionInfo}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Workout',
          onPress: () => startWorkout(dayPlan),
        },
      ]
    );
  };

  const startWorkout = (dayPlan: any) => {
    useWorkoutStore.setState({
      selectedMuscleGroups: dayPlan.muscleGroups,
      selectedWorkoutType: dayPlan.workoutType,
      selectedIntensity: dayPlan.intensity,
      selectedDuration: dayPlan.duration,
    });

    const { generateWorkout } = useWorkoutStore.getState();
    generateWorkout();

    setTimeout(() => {
      router.push('/workout-preview');
    }, 100);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Workout Calendar</Text>
        <TouchableOpacity onPress={() => router.push('/weekly-planner' as any)}>
          <Ionicons name="calendar-outline" size={24} color="#4ECDC4" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Calendar
          key={currentMonth || selectedDate}
          current={currentMonth || selectedDate}
          onDayPress={handleDatePress}
          onMonthChange={(month) => setCurrentMonth(month.dateString)}
          markedDates={markedDates}
          theme={{
            calendarBackground: '#1E1E1E',
            textSectionTitleColor: '#95A5A6',
            selectedDayBackgroundColor: '#4ECDC4',
            selectedDayTextColor: '#121212',
            todayTextColor: '#FFE66D',
            dayTextColor: '#FFFFFF',
            textDisabledColor: '#666',
            dotColor: '#4ECDC4',
            selectedDotColor: '#121212',
            arrowColor: '#4ECDC4',
            monthTextColor: '#FFFFFF',
            textDayFontWeight: '400',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: '600',
          }}
          style={styles.calendar}
        />

        {/* Return to Today Button - Bottom Right */}
        {currentMonth && currentMonth.substring(0, 7) !== todayString.substring(0, 7) && (
          <TouchableOpacity style={styles.returnToTodayButton} onPress={handleReturnToToday}>
            <Ionicons name="today" size={20} color="#FFFFFF" />
            <Text style={styles.returnToTodayText}>Today</Text>
          </TouchableOpacity>
        )}

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>Workout Types</Text>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4ECDC4' }]} />
              <Text style={styles.legendText}>Cardio</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#FF6B6B' }]} />
              <Text style={styles.legendText}>HIIT</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#9B59B6' }]} />
              <Text style={styles.legendText}>Interval</Text>
            </View>
          </View>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#FFE66D' }]} />
              <Text style={styles.legendText}>Power</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#95E1D3' }]} />
              <Text style={styles.legendText}>Strength</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#666' }]} />
              <Text style={styles.legendText}>Rest</Text>
            </View>
          </View>
        </View>

        {/* This Week's Schedule - Only show if plan exists */}
        {currentPlan && isCurrentWeek() && (
          <View style={styles.scheduleSection}>
            <Text style={styles.scheduleTitle}>This Week&apos;s Schedule</Text>
            {currentPlan.days.map((day, index) => {
              const weekStart = new Date(currentPlan.weekStartDate);
              const dayDate = new Date(weekStart);
              dayDate.setDate(weekStart.getDate() + index);
              const dateStr = dayDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
              
              const isToday = getTodayDayIndex() === index;

              return (
                <View key={index} style={[styles.scheduleCard, isToday && styles.todayScheduleCard]}>
                  <View style={styles.scheduleLeft}>
                    <Text style={styles.scheduleDay}>{dateStr}</Text>
                    {isToday && <Text style={styles.todayBadgeSmall}>TODAY</Text>}
                  </View>
                  {day.isRestDay ? (
                    <View style={styles.scheduleRest}>
                      <Ionicons name="bed-outline" size={20} color="#666" />
                      <Text style={styles.scheduleRestText}>Rest Day</Text>
                    </View>
                  ) : (
                    <View style={styles.scheduleWorkout}>
                      <Text style={styles.scheduleWorkoutType}>
                        {day.workoutTypes && day.workoutTypes.length > 1
                          ? day.workoutTypes.map(t => t.toUpperCase()).join(' + ')
                          : day.workoutType.toUpperCase()}
                      </Text>
                      <Text style={styles.scheduleWorkoutDetails}>
                        {day.duration}min • {day.intensity}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* No Plan Message */}
        {(!currentPlan || !isCurrentWeek()) && (
          <View style={styles.noPlanSection}>
            <Ionicons name="calendar-outline" size={32} color="#666" />
            <Text style={styles.noPlanTitle}>No Active Weekly Plan</Text>
            <Text style={styles.noPlanText}>Create a weekly plan to schedule your workouts</Text>
            <TouchableOpacity
              style={styles.createPlanButtonSmall}
              onPress={() => router.push('/weekly-planner' as any)}
            >
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.createPlanTextSmall}>Create Plan</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  calendar: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 16,
    marginTop: 16,
  },
  returnToTodayButton: {
    alignSelf: 'center',
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    marginTop: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  returnToTodayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  noPlanSection: {
    alignItems: 'center',
    padding: 32,
    marginTop: 20,
  },
  noPlanTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
  },
  noPlanText: {
    color: '#95A5A6',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  createPlanButtonSmall: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
  },
  createPlanTextSmall: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  legend: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  legendTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    color: '#CCCCCC',
    fontSize: 12,
  },
  scheduleSection: {
    padding: 16,
  },
  scheduleTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  scheduleCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  todayScheduleCard: {
    borderWidth: 2,
    borderColor: '#FFE66D',
  },
  scheduleLeft: {
    flex: 1,
  },
  scheduleDay: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  todayBadgeSmall: {
    color: '#FFE66D',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 4,
  },
  scheduleRest: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scheduleRestText: {
    color: '#666',
    fontSize: 13,
    marginLeft: 8,
  },
  scheduleWorkout: {
    alignItems: 'flex-end',
  },
  scheduleWorkoutType: {
    color: '#4ECDC4',
    fontSize: 13,
    fontWeight: 'bold',
  },
  scheduleWorkoutDetails: {
    color: '#95A5A6',
    fontSize: 11,
    marginTop: 2,
  },
});
