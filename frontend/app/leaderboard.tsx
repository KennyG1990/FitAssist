import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useThemeStore } from '../src/store/themeStore';

interface LeaderboardEntry {
  rank: number;
  username: string;
  value: number;
  is_me: boolean;
}

export default function LeaderboardScreen() {
  const { getToken } = useAuth();
  const { colors } = useThemeStore();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [metric, setMetric] = useState('fit_coins');
  const [loading, setLoading] = useState(true);

  const METRICS = [
    { id: 'fit_coins', label: 'FitCoins', icon: 'cash' as const },
    { id: 'streak', label: 'Streak', icon: 'flame' as const },
    { id: 'workouts', label: 'Workouts', icon: 'barbell' as const },
  ];

  useEffect(() => { fetchLeaderboard(); }, [metric]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    const token = await getToken();
    try {
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/leaderboard?metric=${metric}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    return colors.textMuted;
  };

  const getMetricLabel = () => {
    if (metric === 'fit_coins') return 'coins';
    if (metric === 'streak') return 'days';
    return 'total';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} data-testid="leaderboard-back-btn">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Leaderboard</Text>
        <Ionicons name="trophy" size={22} color="#FFD700" />
      </View>

      {/* Metric Tabs */}
      <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
        {METRICS.map((m) => (
          <TouchableOpacity
            key={m.id}
            style={[styles.tab, metric === m.id && styles.activeTab]}
            onPress={() => setMetric(m.id)}
            data-testid={`leaderboard-tab-${m.id}`}
          >
            <Ionicons name={m.icon} size={16} color={metric === m.id ? '#4ECDC4' : colors.textMuted} />
            <Text style={[styles.tabText, { color: metric === m.id ? '#4ECDC4' : colors.textMuted }]}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color="#4ECDC4" style={{ marginTop: 40 }} />
      ) : entries.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="trophy-outline" size={48} color={colors.textMuted} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>No data yet. Complete workouts to appear!</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {entries.map((entry) => (
            <View
              key={`${entry.username}-${entry.rank}`}
              style={[
                styles.entryRow,
                { borderBottomColor: colors.border },
                entry.is_me && { backgroundColor: '#4ECDC410' },
              ]}
              data-testid={`leaderboard-entry-${entry.username}`}
            >
              <View style={[styles.rankBadge, { borderColor: getRankColor(entry.rank) }]}>
                <Text style={[styles.rankText, { color: getRankColor(entry.rank) }]}>
                  {entry.rank <= 3 ? ['', '1st', '2nd', '3rd'][entry.rank] : `#${entry.rank}`}
                </Text>
              </View>
              <View style={styles.nameCol}>
                <Text style={[styles.entryName, { color: colors.text }, entry.is_me && { fontWeight: '800' }]}>
                  {entry.username} {entry.is_me ? '(You)' : ''}
                </Text>
              </View>
              <Text style={[styles.entryValue, { color: '#4ECDC4' }]}>
                {entry.value.toLocaleString()} <Text style={styles.valueUnit}>{getMetricLabel()}</Text>
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, gap: 12 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, paddingHorizontal: 8 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  activeTab: { borderBottomWidth: 2, borderBottomColor: '#4ECDC4' },
  tabText: { fontSize: 13, fontWeight: '600' },
  listContent: { paddingBottom: 40 },
  entryRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 0.5, gap: 12 },
  rankBadge: { width: 42, height: 30, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontSize: 12, fontWeight: '800' },
  nameCol: { flex: 1 },
  entryName: { fontSize: 15, fontWeight: '600' },
  entryValue: { fontSize: 15, fontWeight: '700' },
  valueUnit: { fontSize: 10, fontWeight: '400' },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 14 },
});
