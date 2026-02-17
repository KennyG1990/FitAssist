import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useThemeStore } from '../src/store/themeStore';

const TIER_COLORS: Record<string, string> = {
  Bronze: '#CD7F32',
  Silver: '#C0C0C0',
  Gold: '#FFD700',
  Diamond: '#B9F2FF',
  Legendary: '#FF6B6B',
  Mythic: '#A855F7',
};

function getTierColor(tier: string): string {
  for (const [key, color] of Object.entries(TIER_COLORS)) {
    if (tier.startsWith(key)) return color;
  }
  return '#A855F7';
}

interface Milestone {
  id: string;
  category: string;
  label: string;
  tier: string;
  tier_index: number;
  threshold: number;
  icon: string;
  description: string;
  earned: boolean;
  current?: number;
  progress?: number;
}

interface StreakGoal {
  target: number | null;
  current_streak: number;
  progress: number;
  achieved: boolean;
  suggestions: number[];
  next_suggestion: number | null;
}

export default function BadgesScreen() {
  const { getToken } = useAuth();
  const { colors } = useThemeStore();
  const API = process.env.EXPO_PUBLIC_BACKEND_URL;

  const [loading, setLoading] = useState(true);
  const [earned, setEarned] = useState<Milestone[]>([]);
  const [nextTargets, setNextTargets] = useState<Milestone[]>([]);
  const [totalEarned, setTotalEarned] = useState(0);
  const [monthly, setMonthly] = useState<any>(null);
  const [stats, setStats] = useState<any>({});
  const [streakGoal, setStreakGoal] = useState<StreakGoal | null>(null);
  const [showGoalPicker, setShowGoalPicker] = useState(false);
  const [tab, setTab] = useState<'progress' | 'earned' | 'streak'>('progress');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const token = await getToken();
    try {
      const [milestonesRes, goalRes] = await Promise.all([
        fetch(`${API}/api/gamification/milestones/progress`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/api/gamification/streak-goal`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (milestonesRes.ok) {
        const d = await milestonesRes.json();
        setEarned(d.earned);
        setNextTargets(d.next_targets);
        setTotalEarned(d.total_earned);
        setMonthly(d.monthly);
        setStats(d.stats);
      }
      if (goalRes.ok) {
        setStreakGoal(await goalRes.json());
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const setGoal = async (target: number) => {
    const token = await getToken();
    await fetch(`${API}/api/gamification/streak-goal`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ target }),
    });
    setShowGoalPicker(false);
    fetchData();
  };

  const earnedByCategory = earned.reduce((acc: Record<string, Milestone[]>, m) => {
    if (!acc[m.category]) acc[m.category] = [];
    acc[m.category].push(m);
    return acc;
  }, {});

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} data-testid="badges-back-btn">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Achievements</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="ribbon" size={18} color={colors.coin} />
          <Text style={{ color: colors.coin, fontWeight: '700', fontSize: 16 }} data-testid="total-earned">{totalEarned}</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {(['progress', 'earned', 'streak'] as const).map(t => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && { borderBottomColor: colors.accent, borderBottomWidth: 2 }]} onPress={() => setTab(t)} data-testid={`tab-${t}`}>
            <Text style={[styles.tabText, { color: tab === t ? colors.accent : colors.textMuted }]}>{t === 'progress' ? 'Next Up' : t === 'earned' ? 'Earned' : 'Streak Goal'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ─── Progress Tab ─── */}
        {tab === 'progress' && (
          <>
            {/* Monthly Badge */}
            {monthly && (
              <View style={[styles.monthlyCard, { backgroundColor: colors.surface, borderColor: colors.warning }]} data-testid="monthly-card">
                <View style={styles.monthlyHeader}>
                  <Ionicons name="calendar" size={20} color={colors.warning} />
                  <Text style={[styles.monthlyTitle, { color: colors.warning }]}>{monthly.month}</Text>
                </View>
                <Text style={[styles.monthlyCount, { color: colors.text }]}>{monthly.count} workouts this month</Text>
                {monthly.next ? (
                  <View style={{ marginTop: 8 }}>
                    <View style={styles.progressRow}>
                      <Text style={{ color: colors.textMuted, fontSize: 11 }}>{monthly.next.tier}: {monthly.next.threshold} workouts</Text>
                      <Text style={{ color: colors.textMuted, fontSize: 11 }}>{Math.round(monthly.next.progress * 100)}%</Text>
                    </View>
                    <View style={[styles.progressBg, { backgroundColor: colors.surfaceLight }]}>
                      <View style={[styles.progressFill, { width: `${Math.min(monthly.next.progress * 100, 100)}%`, backgroundColor: colors.warning }]} />
                    </View>
                  </View>
                ) : (
                  <View style={[styles.completedTag, { backgroundColor: `${colors.warning}20` }]}>
                    <Ionicons name="checkmark-circle" size={14} color={colors.warning} />
                    <Text style={{ color: colors.warning, fontSize: 12, fontWeight: '600' }}>All monthly tiers unlocked!</Text>
                  </View>
                )}
                {monthly.earned.length > 0 && (
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    {monthly.earned.map((m: Milestone) => (
                      <View key={m.id} style={[styles.miniTier, { backgroundColor: getTierColor(m.tier) + '30', borderColor: getTierColor(m.tier) }]}>
                        <Text style={{ color: getTierColor(m.tier), fontSize: 10, fontWeight: '700' }}>{m.tier}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Next Targets */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Closest Milestones</Text>
            {nextTargets.map((m) => (
              <View key={m.id} style={[styles.targetCard, { backgroundColor: colors.surface }]} data-testid={`target-${m.id}`}>
                <View style={[styles.targetIcon, { backgroundColor: getTierColor(m.tier) + '20' }]}>
                  <Ionicons name={(m.icon as any) || 'ribbon'} size={22} color={getTierColor(m.tier)} />
                </View>
                <View style={styles.targetInfo}>
                  <View style={styles.targetTop}>
                    <Text style={[styles.targetLabel, { color: colors.text }]}>{m.label}</Text>
                    <View style={[styles.tierBadge, { backgroundColor: getTierColor(m.tier) + '30' }]}>
                      <Text style={{ color: getTierColor(m.tier), fontSize: 10, fontWeight: '700' }}>{m.tier}</Text>
                    </View>
                  </View>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>{m.current?.toLocaleString()} / {m.threshold.toLocaleString()}</Text>
                  <View style={[styles.progressBg, { backgroundColor: colors.surfaceLight, marginTop: 4 }]}>
                    <View style={[styles.progressFill, { width: `${Math.min((m.progress || 0) * 100, 100)}%`, backgroundColor: getTierColor(m.tier) }]} />
                  </View>
                </View>
              </View>
            ))}
          </>
        )}

        {/* ─── Earned Tab ─── */}
        {tab === 'earned' && (
          <>
            {earned.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="ribbon-outline" size={48} color={colors.surfaceLight} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>Complete workouts to earn milestones!</Text>
              </View>
            ) : (
              Object.entries(earnedByCategory).map(([cat, milestones]) => (
                <View key={cat} style={{ marginBottom: 16 }}>
                  <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{cat.replace(/^type_|^muscle_/, '').replace(/_/g, ' ').toUpperCase()}</Text>
                  <View style={styles.earnedGrid}>
                    {milestones.map((m) => (
                      <View key={m.id} style={[styles.earnedCard, { backgroundColor: getTierColor(m.tier) + '15', borderColor: getTierColor(m.tier) }]} data-testid={`earned-${m.id}`}>
                        <Ionicons name={(m.icon as any) || 'ribbon'} size={24} color={getTierColor(m.tier)} />
                        <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700', textAlign: 'center' }}>{m.label}</Text>
                        <Text style={{ color: getTierColor(m.tier), fontSize: 10, fontWeight: '700' }}>{m.tier}</Text>
                        <Text style={{ color: colors.textMuted, fontSize: 9 }}>{m.threshold.toLocaleString()}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {/* ─── Streak Goal Tab ─── */}
        {tab === 'streak' && streakGoal && (
          <>
            {/* Current Streak */}
            <View style={[styles.streakHero, { backgroundColor: colors.surface }]}>
              <Ionicons name="flame" size={48} color={streakGoal.current_streak > 0 ? colors.danger : colors.textMuted} />
              <Text style={[styles.streakNum, { color: colors.text }]}>{streakGoal.current_streak}</Text>
              <Text style={[styles.streakLabel, { color: colors.textMuted }]}>Day Streak</Text>
            </View>

            {/* Goal Progress */}
            {streakGoal.target ? (
              <View style={[styles.goalCard, { backgroundColor: colors.surface, borderColor: streakGoal.achieved ? colors.accent : colors.warning }]}>
                <Text style={[styles.goalTitle, { color: colors.text }]}>
                  {streakGoal.achieved ? 'Goal Achieved!' : 'Current Goal'}
                </Text>
                <Text style={{ color: streakGoal.achieved ? colors.accent : colors.warning, fontSize: 28, fontWeight: '800' }}>
                  {streakGoal.target} Days
                </Text>
                <View style={[styles.progressBg, { backgroundColor: colors.surfaceLight, marginTop: 8, height: 8 }]}>
                  <View style={[styles.progressFill, { width: `${Math.min(streakGoal.progress * 100, 100)}%`, height: 8, backgroundColor: streakGoal.achieved ? colors.accent : colors.warning }]} />
                </View>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 6 }}>
                  {streakGoal.current_streak} / {streakGoal.target} days ({Math.round(streakGoal.progress * 100)}%)
                </Text>
                {streakGoal.achieved && streakGoal.next_suggestion && (
                  <TouchableOpacity style={[styles.nextGoalBtn, { backgroundColor: colors.accent }]} onPress={() => setGoal(streakGoal.next_suggestion!)} data-testid="next-goal-btn">
                    <Text style={{ color: '#121212', fontWeight: '700' }}>Set Next Goal: {streakGoal.next_suggestion} Days</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setShowGoalPicker(true)} style={{ marginTop: 8 }}>
                  <Text style={{ color: colors.accent, fontSize: 13, fontWeight: '600' }}>Change Goal</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.goalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.goalTitle, { color: colors.text }]}>Set Your Streak Goal</Text>
                <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 12 }}>Pick a target to work towards</Text>
                <TouchableOpacity style={[styles.nextGoalBtn, { backgroundColor: colors.accent }]} onPress={() => setShowGoalPicker(true)} data-testid="set-goal-btn">
                  <Ionicons name="flag" size={16} color="#121212" />
                  <Text style={{ color: '#121212', fontWeight: '700' }}>Choose Goal</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Streak Milestone Progress */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginTop: 16 }]}>Streak Milestones</Text>
            {nextTargets.filter(t => t.category === 'streak').map(m => (
              <View key={m.id} style={[styles.targetCard, { backgroundColor: colors.surface }]}>
                <View style={[styles.targetIcon, { backgroundColor: getTierColor(m.tier) + '20' }]}>
                  <Ionicons name="flame" size={22} color={getTierColor(m.tier)} />
                </View>
                <View style={styles.targetInfo}>
                  <Text style={[styles.targetLabel, { color: colors.text }]}>{m.tier}: {m.threshold} days</Text>
                  <View style={[styles.progressBg, { backgroundColor: colors.surfaceLight, marginTop: 4 }]}>
                    <View style={[styles.progressFill, { width: `${Math.min((m.progress || 0) * 100, 100)}%`, backgroundColor: getTierColor(m.tier) }]} />
                  </View>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Goal Picker Modal */}
      <Modal visible={showGoalPicker} transparent animationType="slide" onRequestClose={() => setShowGoalPicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Set Streak Goal</Text>
              <TouchableOpacity onPress={() => setShowGoalPicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {(streakGoal?.suggestions || []).map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.goalOption, { backgroundColor: colors.surfaceLight }, streakGoal?.target === s && { borderColor: colors.accent, borderWidth: 2 }]}
                  onPress={() => setGoal(s)}
                  data-testid={`goal-option-${s}`}
                >
                  <Ionicons name="flame" size={18} color={s <= (streakGoal?.current_streak || 0) ? colors.accent : colors.warning} />
                  <Text style={[styles.goalOptionText, { color: colors.text }]}>{s} Day{s > 1 ? 's' : ''}</Text>
                  {s <= (streakGoal?.current_streak || 0) && (
                    <Ionicons name="checkmark-circle" size={16} color={colors.accent} style={{ marginLeft: 'auto' }} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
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
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, marginTop: 4 },
  monthlyCard: { borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1.5, borderLeftWidth: 4 },
  monthlyHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  monthlyTitle: { fontSize: 16, fontWeight: '700' },
  monthlyCount: { fontSize: 22, fontWeight: '800' },
  completedTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, marginTop: 8 },
  miniTier: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  progressBg: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  targetCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 12, marginBottom: 8, gap: 12 },
  targetIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  targetInfo: { flex: 1 },
  targetTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  targetLabel: { fontSize: 14, fontWeight: '700' },
  tierBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  earnedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  earnedCard: { width: '31%', borderRadius: 10, borderWidth: 1, padding: 10, alignItems: 'center', gap: 4 },
  emptyState: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  emptyText: { fontSize: 14, textAlign: 'center' },
  streakHero: { borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 16 },
  streakNum: { fontSize: 48, fontWeight: '800', marginTop: 4 },
  streakLabel: { fontSize: 14 },
  goalCard: { borderRadius: 14, padding: 20, alignItems: 'center', borderWidth: 1.5, marginBottom: 16 },
  goalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  nextGoalBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10, marginTop: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '60%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  goalOption: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 10, marginBottom: 6 },
  goalOptionText: { fontSize: 15, fontWeight: '600' },
});
