import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useThemeStore } from '../src/store/themeStore';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  earned: boolean;
  earned_at: string | null;
}

export default function BadgesScreen() {
  const { getToken } = useAuth();
  const { colors } = useThemeStore();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchBadges(); }, []);

  const fetchBadges = async () => {
    const token = await getToken();
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/gamification/badges/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBadges(data.badges);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const earnedCount = badges.filter((b) => b.earned).length;
  const categories = [...new Set(badges.map((b) => b.category))];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} data-testid="badges-back-btn">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Badges</Text>
        <Text style={[styles.headerCount, { color: colors.accent }]}>{earnedCount}/{badges.length}</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#4ECDC4" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {categories.map((cat) => (
            <View key={cat} style={styles.categorySection}>
              <Text style={[styles.categoryLabel, { color: colors.textMuted }]}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </Text>
              <View style={styles.badgeGrid}>
                {badges
                  .filter((b) => b.category === cat)
                  .map((badge) => (
                    <View
                      key={badge.id}
                      style={[
                        styles.badgeCard,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                        badge.earned && { borderColor: '#4ECDC4', backgroundColor: '#4ECDC420' },
                      ]}
                      data-testid={`badge-${badge.id}`}
                    >
                      <Ionicons
                        name={(badge.icon as any) || 'ribbon'}
                        size={28}
                        color={badge.earned ? '#4ECDC4' : colors.textMuted}
                        style={!badge.earned && { opacity: 0.3 }}
                      />
                      <Text
                        style={[
                          styles.badgeName,
                          { color: badge.earned ? colors.text : colors.textMuted },
                          !badge.earned && { opacity: 0.5 },
                        ]}
                      >
                        {badge.name}
                      </Text>
                      <Text
                        style={[
                          styles.badgeDesc,
                          { color: colors.textMuted },
                          !badge.earned && { opacity: 0.4 },
                        ]}
                      >
                        {badge.description}
                      </Text>
                      {badge.earned && (
                        <View style={styles.earnedTag}>
                          <Ionicons name="checkmark-circle" size={12} color="#4ECDC4" />
                          <Text style={styles.earnedText}>Earned</Text>
                        </View>
                      )}
                    </View>
                  ))}
              </View>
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
  headerCount: { fontSize: 16, fontWeight: '700' },
  content: { padding: 16 },
  categorySection: { marginBottom: 20 },
  categoryLabel: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badgeCard: {
    width: '47%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  badgeName: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  badgeDesc: { fontSize: 10, textAlign: 'center' },
  earnedTag: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  earnedText: { fontSize: 10, color: '#4ECDC4', fontWeight: '600' },
});
