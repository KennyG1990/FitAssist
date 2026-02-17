import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useThemeStore } from '../src/store/themeStore';
import { useWorkoutStore } from '../src/store/workoutStore';

interface Track {
  id: string;
  name: string;
  artist: string;
  album_art: string | null;
  uri: string;
  duration_ms: number;
}

interface SpotifyStatus {
  connected: boolean;
  display_name?: string;
  is_premium?: boolean;
  image?: string;
}

export default function SpotifyScreen() {
  const { getToken } = useAuth();
  const { colors } = useThemeStore();
  const { selectedWorkoutType } = useWorkoutStore();
  const [status, setStatus] = useState<SpotifyStatus>({ connected: false });
  const [recommendations, setRecommendations] = useState<Track[]>([]);
  const [playback, setPlayback] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [selectedType, setSelectedType] = useState(selectedWorkoutType || 'strength');

  const API = process.env.EXPO_PUBLIC_BACKEND_URL;
  const WORKOUT_TYPES = ['hiit', 'cardio', 'strength', 'power', 'mobility', 'interval'];
  const ENERGY_LABELS: Record<string, string> = {
    hiit: 'Max Energy',
    cardio: 'High Energy',
    interval: 'High Energy',
    power: 'Medium-High',
    strength: 'Medium',
    mobility: 'Chill',
  };

  useEffect(() => { checkStatus(); }, []);

  const checkStatus = async () => {
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/spotify/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        if (data.connected) fetchPlayback();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const connectSpotify = async () => {
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/spotify/login`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { auth_url } = await res.json();
        await Linking.openURL(auth_url);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const disconnectSpotify = async () => {
    const token = await getToken();
    await fetch(`${API}/api/spotify/disconnect`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setStatus({ connected: false });
    setRecommendations([]);
    setPlayback(null);
  };

  const fetchPlayback = async () => {
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/spotify/playback`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setPlayback(await res.json());
    } catch (e) {}
  };

  const fetchRecommendations = async (type: string) => {
    setLoadingRecs(true);
    setSelectedType(type);
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/spotify/recommendations?workout_type=${type}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.tracks);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRecs(false);
    }
  };

  const playTrack = async (uri: string) => {
    const token = await getToken();
    try {
      await fetch(`${API}/api/spotify/play`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ track_uri: uri }),
      });
      fetchPlayback();
    } catch (e) {
      console.error(e);
    }
  };

  const controlPlayback = async (action: 'play' | 'pause' | 'next' | 'previous') => {
    const token = await getToken();
    await fetch(`${API}/api/spotify/${action}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setTimeout(fetchPlayback, 500);
  };

  const formatDuration = (ms: number) => {
    const min = Math.floor(ms / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  if (loading) return <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}><ActivityIndicator color="#1DB954" style={{ marginTop: 40 }} /></SafeAreaView>;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} data-testid="spotify-back-btn">
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Spotify</Text>
        <Ionicons name="musical-notes" size={22} color="#1DB954" />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!status.connected ? (
          <View style={styles.connectSection}>
            <View style={[styles.spotifyLogo, { backgroundColor: '#1DB954' }]}>
              <Ionicons name="musical-notes" size={48} color="#FFF" />
            </View>
            <Text style={[styles.connectTitle, { color: colors.text }]}>Connect Spotify</Text>
            <Text style={[styles.connectDesc, { color: colors.textMuted }]}>
              Get workout-matched music based on your exercise energy. Control playback from inside FitAssist.
            </Text>
            <TouchableOpacity style={styles.connectBtn} onPress={connectSpotify} data-testid="spotify-connect-btn">
              <Ionicons name="musical-notes" size={20} color="#FFF" />
              <Text style={styles.connectBtnText}>Connect with Spotify</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Connected Status */}
            <View style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.statusRow}>
                <Ionicons name="checkmark-circle" size={20} color="#1DB954" />
                <Text style={[styles.statusName, { color: colors.text }]}>{status.display_name}</Text>
                <TouchableOpacity onPress={disconnectSpotify} data-testid="spotify-disconnect-btn">
                  <Text style={{ color: '#FF6B6B', fontSize: 12 }}>Disconnect</Text>
                </TouchableOpacity>
              </View>
              {!status.is_premium && (
                <Text style={styles.premiumNote}>
                  Spotify Premium required for playback control
                </Text>
              )}
            </View>

            {/* Now Playing */}
            {playback?.is_playing && (
              <View style={[styles.nowPlaying, { backgroundColor: '#1DB95420', borderColor: '#1DB954' }]}>
                <Text style={[styles.npLabel, { color: '#1DB954' }]}>Now Playing</Text>
                <Text style={[styles.npTrack, { color: colors.text }]}>{playback.track_name}</Text>
                <Text style={[styles.npArtist, { color: colors.textMuted }]}>{playback.artist}</Text>
                <View style={styles.controls}>
                  <TouchableOpacity onPress={() => controlPlayback('previous')} data-testid="spotify-prev-btn">
                    <Ionicons name="play-skip-back" size={24} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => controlPlayback(playback.is_playing ? 'pause' : 'play')} data-testid="spotify-playpause-btn">
                    <Ionicons name={playback.is_playing ? 'pause-circle' : 'play-circle'} size={40} color="#1DB954" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => controlPlayback('next')} data-testid="spotify-next-btn">
                    <Ionicons name="play-skip-forward" size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Workout Energy Selector */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Workout Energy</Text>
            <Text style={[styles.sectionDesc, { color: colors.textMuted }]}>Pick your workout type for matched music</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeRow}>
              {WORKOUT_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeChip,
                    { borderColor: colors.border },
                    selectedType === t && { borderColor: '#1DB954', backgroundColor: '#1DB95420' },
                  ]}
                  onPress={() => fetchRecommendations(t)}
                  data-testid={`spotify-type-${t}`}
                >
                  <Text style={[styles.typeLabel, { color: selectedType === t ? '#1DB954' : colors.text }]}>
                    {t.toUpperCase()}
                  </Text>
                  <Text style={[styles.energyLabel, { color: colors.textMuted }]}>{ENERGY_LABELS[t]}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Recommendations */}
            {loadingRecs ? (
              <ActivityIndicator color="#1DB954" style={{ marginTop: 20 }} />
            ) : recommendations.length > 0 ? (
              <View style={styles.trackList}>
                {recommendations.map((track) => (
                  <TouchableOpacity
                    key={track.id}
                    style={[styles.trackRow, { borderBottomColor: colors.border }]}
                    onPress={() => playTrack(track.uri)}
                    data-testid={`spotify-track-${track.id}`}
                  >
                    <View style={styles.trackInfo}>
                      <Text style={[styles.trackName, { color: colors.text }]} numberOfLines={1}>{track.name}</Text>
                      <Text style={[styles.trackArtist, { color: colors.textMuted }]} numberOfLines={1}>{track.artist}</Text>
                    </View>
                    <Text style={[styles.trackDuration, { color: colors.textMuted }]}>{formatDuration(track.duration_ms)}</Text>
                    <Ionicons name="play-circle-outline" size={24} color="#1DB954" />
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.emptyRecs}>
                <Ionicons name="musical-notes-outline" size={40} color={colors.textMuted} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Tap a workout type above to get matched songs
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, gap: 12 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40 },
  connectSection: { alignItems: 'center', paddingTop: 40, gap: 16 },
  spotifyLogo: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  connectTitle: { fontSize: 22, fontWeight: '700' },
  connectDesc: { fontSize: 14, textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 },
  connectBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#1DB954', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 30, marginTop: 8 },
  connectBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  statusCard: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusName: { flex: 1, fontSize: 15, fontWeight: '600' },
  premiumNote: { color: '#FF9F43', fontSize: 11, marginTop: 6 },
  nowPlaying: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 16, alignItems: 'center' },
  npLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  npTrack: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  npArtist: { fontSize: 13, marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 24, marginTop: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginTop: 8 },
  sectionDesc: { fontSize: 12, marginTop: 2, marginBottom: 10 },
  typeRow: { marginBottom: 16 },
  typeChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, marginRight: 8, alignItems: 'center' },
  typeLabel: { fontSize: 12, fontWeight: '700' },
  energyLabel: { fontSize: 9, marginTop: 2 },
  trackList: { marginTop: 4 },
  trackRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 0.5, gap: 10 },
  trackInfo: { flex: 1 },
  trackName: { fontSize: 14, fontWeight: '600' },
  trackArtist: { fontSize: 12, marginTop: 1 },
  trackDuration: { fontSize: 11 },
  emptyRecs: { alignItems: 'center', paddingTop: 40, gap: 12 },
  emptyText: { fontSize: 13, textAlign: 'center' },
});
