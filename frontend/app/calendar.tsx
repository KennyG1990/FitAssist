import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWeeklyPlanStore } from '../src/store/weeklyPlanStore';
import { useWorkoutStore } from '../src/store/workoutStore';

const WORKOUT_TYPE_COLORS: Record<string, string> = {
  hiit: '#FF6B6B',
  cardio: '#4ECDC4',
  power: '#FFE66D',
  strength: '#95E1D3',
  mobility: '#DDA0DD',
  interval: '#9B59B6',
};

export default function CalendarScreen() {
  const { currentPlan, getTodayDayIndex, isCurrentWeek } = useWeeklyPlanStore();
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

    Alert.alert(
      `Workout Details`,
      `Type: ${typeNames.toUpperCase()}\nIntensity: ${dayPlan.intensity}\nDuration: ${dayPlan.duration} min\nMuscles: ${dayPlan.muscleGroups.length} groups`,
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
        {!currentPlan || !isCurrentWeek() ? (
          <View style={styles.noPlanBanner}>
            <Ionicons name="calendar-outline" size={48} color="#666" />
            <Text style={styles.noPlanText}>No Active Weekly Plan</Text>
            <Text style={styles.noPlanSubtext}>Create a weekly plan to see your scheduled workouts</Text>
            <TouchableOpacity
              style={styles.createPlanButton}
              onPress={() => router.push('/weekly-planner' as any)}
            >
              <Text style={styles.createPlanText}>Create Weekly Plan</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Calendar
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

            {/* Return to Today Button */}
            {currentMonth !== todayString && (
              <TouchableOpacity style={styles.returnToTodayButton} onPress={handleReturnToToday}>
                <Ionicons name="today" size={20} color="#FFFFFF" />
                <Text style={styles.returnToTodayText}>Today</Text>
              </TouchableOpacity>
            )}

            {/* Legend */}
            <View style={styles.legend}>
              <Text style={styles.legendTitle}>Legend</Text>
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

            {/* This Week's Schedule */}
            <View style={styles.scheduleSection}>
              <Text style={styles.scheduleTitle}>This Week's Schedule</Text>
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
          </>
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
  noPlanBanner: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 60,
  },
  noPlanText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
  },
  noPlanSubtext: {
    color: '#95A5A6',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  createPlanButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  createPlanText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
  calendar: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 16,
    marginTop: 16,
  },
  returnToTodayButton: {
    position: 'absolute',
    right: 24,
    top: 80,
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 10,
  },
  returnToTodayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 6,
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
