import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useThemeStore } from '../src/store/themeStore';
import { useWorkoutStore } from '../src/store/workoutStore';

interface EquipmentOption {
  id: string;
  name: string;
  icon: string;
}

export default function EquipmentScreen() {
  const { getToken } = useAuth();
  const { colors } = useThemeStore();
  const { setUserEquipment } = useWorkoutStore();
  const [options, setOptions] = useState<EquipmentOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const token = await getToken();
    try {
      const [optRes, myRes] = await Promise.all([
        fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/equipment/options`),
        fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/equipment/mine`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (optRes.ok) setOptions((await optRes.json()).options);
      if (myRes.ok) setSelected((await myRes.json()).equipment);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const save = async () => {
    setSaving(true);
    const token = await getToken();
    try {
      await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/equipment`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ equipment: selected }),
      });
      setUserEquipment(selected);
      router.back();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} data-testid="equipment-back-btn">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>My Equipment</Text>
        <TouchableOpacity onPress={save} disabled={saving} data-testid="equipment-save-btn">
          <Text style={{ color: '#4ECDC4', fontWeight: '700', fontSize: 16 }}>{saving ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        Select the equipment you have access to. Workouts will adapt to your gear.
      </Text>

      {loading ? (
        <ActivityIndicator color="#4ECDC4" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {options.map((opt) => {
            const isSelected = selected.includes(opt.id);
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  isSelected && { borderColor: '#4ECDC4', backgroundColor: '#4ECDC420' },
                ]}
                onPress={() => toggle(opt.id)}
                data-testid={`equipment-${opt.id}`}
              >
                <Ionicons
                  name={(opt.icon as any) || 'fitness'}
                  size={28}
                  color={isSelected ? '#4ECDC4' : colors.textMuted}
                />
                <Text style={[styles.cardLabel, { color: isSelected ? '#4ECDC4' : colors.text }]}>
                  {opt.name}
                </Text>
                {isSelected && <Ionicons name="checkmark-circle" size={18} color="#4ECDC4" />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, gap: 12 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  subtitle: { fontSize: 13, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  card: {
    width: '30%',
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  cardLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
});
