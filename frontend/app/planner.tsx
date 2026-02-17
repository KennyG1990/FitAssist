import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Modal, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useThemeStore } from '../src/store/themeStore';

const WORKOUT_TYPES = ['hiit', 'cardio', 'strength', 'power', 'mobility', 'interval'];
const MUSCLE_GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'core', 'glutes'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

interface PlannedWorkout {
  id?: string;
  date: string;
  workout_type: string;
  muscle_groups: string[];
  duration: number;
  notes: string | null;
  completed: boolean;
}

export default function PlannerScreen() {
  const { getToken } = useAuth();
  const { colors } = useThemeStore();
  const API = process.env.EXPO_PUBLIC_BACKEND_URL;

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [workouts, setWorkouts] = useState<PlannedWorkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newType, setNewType] = useState('strength');
  const [newMuscles, setNewMuscles] = useState<string[]>([]);
  const [newDuration, setNewDuration] = useState('30');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const fetchWorkouts = useCallback(async () => {
    setLoading(true);
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/planner/workouts?month=${month + 1}&year=${year}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWorkouts(data.workouts);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => { fetchWorkouts(); }, [fetchWorkouts]);

  const navigateMonth = (dir: number) => {
    setCurrentDate(new Date(year, month + dir, 1));
    setSelectedDate(null);
  };

  const getDaysInMonth = () => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = Array(firstDay).fill(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  };

  const dateStr = (day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const workoutsForDate = (d: string) => workouts.filter(w => w.date === d);
  const todayStr = (() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`; })();

  const handleAdd = async () => {
    if (!selectedDate || newMuscles.length === 0) return;
    setSaving(true);
    const token = await getToken();
    try {
      await fetch(`${API}/api/planner/workouts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDate, workout_type: newType, muscle_groups: newMuscles, duration: parseInt(newDuration) || 30, notes: newNotes || null }),
      });
      setShowAdd(false);
      setNewMuscles([]);
      setNewNotes('');
      fetchWorkouts();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const token = await getToken();
    await fetch(`${API}/api/planner/workouts/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchWorkouts();
  };

  const handleToggleComplete = async (w: PlannedWorkout) => {
    const token = await getToken();
    await fetch(`${API}/api/planner/workouts/${w.id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !w.completed }),
    });
    fetchWorkouts();
  };

  const toggleMuscle = (m: string) => setNewMuscles(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]);

  const selectedWorkouts = selectedDate ? workoutsForDate(selectedDate) : [];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} data-testid="planner-back-btn">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Workout Planner</Text>
        <Ionicons name="calendar" size={22} color={colors.accent} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Month Nav */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={() => navigateMonth(-1)} data-testid="planner-prev-month">
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.monthLabel, { color: colors.text }]}>{MONTHS[month]} {year}</Text>
          <TouchableOpacity onPress={() => navigateMonth(1)} data-testid="planner-next-month">
            <Ionicons name="chevron-forward" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Day Headers */}
        <View style={styles.dayHeaders}>
          {DAYS.map(d => <Text key={d} style={[styles.dayHeader, { color: colors.textMuted }]}>{d}</Text>)}
        </View>

        {/* Calendar Grid */}
        {loading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 40 }} /> : (
          <View style={styles.calGrid}>
            {getDaysInMonth().map((day, i) => {
              if (day === null) return <View key={`e-${i}`} style={styles.dayCell} />;
              const ds = dateStr(day);
              const dayWorkouts = workoutsForDate(ds);
              const isToday = ds === todayStr;
              const isSelected = ds === selectedDate;
              return (
                <TouchableOpacity
                  key={ds}
                  style={[
                    styles.dayCell,
                    { backgroundColor: colors.surface },
                    isToday && { borderColor: colors.accent, borderWidth: 2 },
                    isSelected && { backgroundColor: `${colors.accent}30` },
                  ]}
                  onPress={() => setSelectedDate(ds)}
                  data-testid={`planner-day-${day}`}
                >
                  <Text style={[styles.dayNum, { color: isToday ? colors.accent : colors.text }]}>{day}</Text>
                  {dayWorkouts.length > 0 && (
                    <View style={styles.dotRow}>
                      {dayWorkouts.slice(0, 3).map((w, j) => (
                        <View key={j} style={[styles.dot, { backgroundColor: w.completed ? colors.accent : colors.warning }]} />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Selected Date Detail */}
        {selectedDate && (
          <View style={{ marginTop: 16 }}>
            <View style={styles.detailHeader}>
              <Text style={[styles.detailDate, { color: colors.text }]}>
                {new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </Text>
              <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.accent }]} onPress={() => setShowAdd(true)} data-testid="planner-add-btn">
                <Ionicons name="add" size={18} color="#121212" />
                <Text style={{ color: '#121212', fontWeight: '700', fontSize: 13 }}>Plan Workout</Text>
              </TouchableOpacity>
            </View>

            {selectedWorkouts.length === 0 ? (
              <View style={[styles.emptyDay, { backgroundColor: colors.surface }]}>
                <Ionicons name="calendar-outline" size={32} color={colors.textMuted} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>Rest day - No workouts planned</Text>
              </View>
            ) : (
              selectedWorkouts.map((w, idx) => (
                <View key={idx} style={[styles.workoutCard, { backgroundColor: colors.surface, borderLeftColor: w.completed ? colors.accent : colors.warning }]}>
                  <View style={styles.cardTop}>
                    <Text style={[styles.cardType, { color: colors.text }]}>{w.workout_type.charAt(0).toUpperCase() + w.workout_type.slice(1)}</Text>
                    <Text style={[styles.cardDur, { color: colors.textMuted }]}>{w.duration} min</Text>
                  </View>
                  <View style={styles.chipRow}>
                    {w.muscle_groups.map(m => (
                      <View key={m} style={[styles.chip, { backgroundColor: colors.surfaceLight }]}>
                        <Text style={[styles.chipText, { color: colors.textSecondary }]}>{m}</Text>
                      </View>
                    ))}
                  </View>
                  {w.notes && <Text style={[styles.noteText, { color: colors.textMuted }]}>{w.notes}</Text>}
                  <View style={styles.cardActions}>
                    <TouchableOpacity onPress={() => handleToggleComplete(w)} style={[styles.actionBtn, { borderColor: w.completed ? colors.accent : colors.border }]} data-testid={`planner-toggle-${idx}`}>
                      <Ionicons name={w.completed ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={w.completed ? colors.accent : colors.textMuted} />
                      <Text style={{ color: w.completed ? colors.accent : colors.textMuted, fontSize: 12 }}>{w.completed ? 'Done' : 'Mark Done'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(w.id!)} data-testid={`planner-delete-${idx}`}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Add Workout Modal */}
      <Modal visible={showAdd} animationType="slide" transparent onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Plan Workout</Text>
              <TouchableOpacity onPress={() => setShowAdd(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Workout Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {WORKOUT_TYPES.map(t => (
                <TouchableOpacity key={t} style={[styles.typeChip, { borderColor: colors.border }, newType === t && { borderColor: colors.accent, backgroundColor: `${colors.accent}20` }]} onPress={() => setNewType(t)}>
                  <Text style={{ color: newType === t ? colors.accent : colors.text, fontWeight: '600', fontSize: 12 }}>{t.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Muscle Groups</Text>
            <View style={styles.muscleGrid}>
              {MUSCLE_GROUPS.map(m => (
                <TouchableOpacity key={m} style={[styles.muscleChip, { borderColor: colors.border }, newMuscles.includes(m) && { borderColor: colors.accent, backgroundColor: `${colors.accent}20` }]} onPress={() => toggleMuscle(m)}>
                  <Text style={{ color: newMuscles.includes(m) ? colors.accent : colors.text, fontSize: 12, fontWeight: '600' }}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Duration (min)</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]} value={newDuration} onChangeText={setNewDuration} keyboardType="number-pad" />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Notes (optional)</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border, minHeight: 50 }]} value={newNotes} onChangeText={setNewNotes} multiline placeholder="e.g. Focus on form" placeholderTextColor={colors.textMuted} />

            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.accent }, saving && { opacity: 0.6 }]} onPress={handleAdd} disabled={saving || newMuscles.length === 0} data-testid="planner-save-btn">
              {saving ? <ActivityIndicator color="#121212" /> : <Text style={styles.saveBtnText}>Add to Plan</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, gap: 12 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40 },
  monthNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  monthLabel: { fontSize: 18, fontWeight: '700' },
  dayHeaders: { flexDirection: 'row', marginBottom: 8 },
  dayHeader: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8, marginBottom: 4 },
  dayNum: { fontSize: 14, fontWeight: '600' },
  dotRow: { flexDirection: 'row', gap: 3, marginTop: 3 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  detailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  detailDate: { fontSize: 16, fontWeight: '700' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  emptyDay: { padding: 24, borderRadius: 12, alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 13 },
  workoutCard: { borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardType: { fontSize: 15, fontWeight: '700' },
  cardDur: { fontSize: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 },
  chipText: { fontSize: 11 },
  noteText: { fontSize: 12, fontStyle: 'italic', marginBottom: 8 },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  typeChip: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  muscleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  muscleChip: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 12 },
  saveBtn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 4 },
  saveBtnText: { color: '#121212', fontWeight: '700', fontSize: 16 },
});
