import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useThemeStore } from '../../src/store/themeStore';
import { useWorkoutStore } from '../../src/store/workoutStore';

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
}

const WORKOUT_TYPES = ['hiit', 'cardio', 'strength', 'power', 'mobility', 'interval'];
const ENERGY_LABELS: Record<string, string> = {
  hiit: 'Max Energy', cardio: 'High Energy', interval: 'High Energy',
  power: 'Medium-High', strength: 'Medium', mobility: 'Chill',
};

// Curated fallback playlists when API recommendations fail
const CURATED_PLAYLISTS: Record<string, { name: string; description: string; uri: string }[]> = {
  hiit: [
    { name: 'Beast Mode', description: 'High-intensity bangers', uri: 'spotify:playlist:37i9dQZF1DX76Wlfdnj7AP' },
    { name: 'Workout Twerkout', description: 'Hip-hop energy', uri: 'spotify:playlist:37i9dQZF1DX0HRj9P7NxeE' },
    { name: 'Power Workout', description: 'Electronic power', uri: 'spotify:playlist:37i9dQZF1DX20Clhhp3pBk' },
  ],
  cardio: [
    { name: 'Cardio', description: 'Keep your heart pumping', uri: 'spotify:playlist:37i9dQZF1DX0HRj9P7NxeE' },
    { name: 'Running Wild', description: 'For your runs', uri: 'spotify:playlist:37i9dQZF1DWUVpAXiEPK8P' },
    { name: 'Dance Party', description: 'Pop dance hits', uri: 'spotify:playlist:37i9dQZF1DX0BcQWzuB7ZO' },
  ],
  strength: [
    { name: 'Gym Motivation', description: 'Lift heavier', uri: 'spotify:playlist:37i9dQZF1DX70RN3TfnE9m' },
    { name: 'All Out 00s', description: 'Classic energy', uri: 'spotify:playlist:37i9dQZF1DX4o1oenSJRJd' },
    { name: 'Rock Workout', description: 'Rock your reps', uri: 'spotify:playlist:37i9dQZF1DWTl4y3vgJOXW' },
  ],
  power: [
    { name: 'Power Metal', description: 'Heavy lifting energy', uri: 'spotify:playlist:37i9dQZF1DWTcqUzwhNmKv' },
    { name: 'Rap Workout', description: 'Hip-hop power', uri: 'spotify:playlist:37i9dQZF1DX0UrRvztWcAU' },
    { name: 'Adrenaline', description: 'Maximum intensity', uri: 'spotify:playlist:37i9dQZF1DX6GwdWRQMQpq' },
  ],
  mobility: [
    { name: 'Deep Focus', description: 'Calm stretching', uri: 'spotify:playlist:37i9dQZF1DWZeKCadgRdKQ' },
    { name: 'Yoga & Meditation', description: 'Gentle recovery', uri: 'spotify:playlist:37i9dQZF1DX9uKNf5jGX6m' },
    { name: 'Peaceful Piano', description: 'Piano chill', uri: 'spotify:playlist:37i9dQZF1DX4sWSpwq3LiO' },
  ],
  interval: [
    { name: 'EDM Workout', description: 'Electronic intervals', uri: 'spotify:playlist:37i9dQZF1DX8tZsk68tuDw' },
    { name: 'Hype', description: 'Hip-hop intervals', uri: 'spotify:playlist:37i9dQZF1DX4eRPd9frC1m' },
    { name: 'Motivation Mix', description: 'Mixed energy', uri: 'spotify:playlist:37i9dQZF1DXdxcBWuJkbcy' },
  ],
};

export default function SpotifyScreen() {
  const { getToken, user } = useAuth();
  const { colors } = useThemeStore();
  const { selectedWorkoutType } = useWorkoutStore();
  const [status, setStatus] = useState<SpotifyStatus>({ connected: false });
  const [recommendations, setRecommendations] = useState<Track[]>([]);
  const [playback, setPlayback] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [selectedType, setSelectedType] = useState(selectedWorkoutType || 'strength');
  const [recError, setRecError] = useState<string | null>(null);

  // App premium status controls in-app Spotify controls
  const isAppPremium = user?.is_premium === true;

  const API = process.env.EXPO_PUBLIC_BACKEND_URL;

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
        if (data.connected) {
          fetchPlayback();
          fetchRecommendations(selectedType);
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const connectSpotify = async () => {
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/spotify/login`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const { auth_url } = await res.json();
        await Linking.openURL(auth_url);
      }
    } catch (e) { console.error(e); }
  };

  const disconnectSpotify = async () => {
    const token = await getToken();
    await fetch(`${API}/api/spotify/disconnect`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    setStatus({ connected: false });
    setRecommendations([]);
    setPlayback(null);
  };

  const fetchPlayback = async () => {
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/spotify/playback`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setPlayback(await res.json());
    } catch (e) {}
  };

  const fetchRecommendations = async (type: string) => {
    setLoadingRecs(true);
    setSelectedType(type);
    setRecError(null);
    const token = await getToken();
    try {
      const res = await fetch(`${API}/api/spotify/recommendations?workout_type=${type}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.tracks && data.tracks.length > 0) {
          setRecommendations(data.tracks);
        } else {
          setRecommendations([]);
          setRecError('No tracks found. Showing curated playlists instead.');
        }
      } else {
        setRecommendations([]);
        setRecError('Could not load recommendations. Showing curated playlists instead.');
      }
    } catch (e) {
      setRecommendations([]);
      setRecError('Connection error. Showing curated playlists instead.');
    } finally {
      setLoadingRecs(false);
    }
  };

  const playTrack = async (uri: string, trackId: string) => {
    if (isAppPremium && status.is_premium) {
      // App Premium + Spotify Premium: play via Spotify Connect (in-app controls)
      const token = await getToken();
      try {
        const res = await fetch(`${API}/api/spotify/play`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ track_uri: uri }),
        });
        if (res.ok) {
          setTimeout(fetchPlayback, 500);
        } else {
          // Fallback: open in Spotify app if Connect fails (no active device)
          Linking.openURL(`spotify:track:${trackId}`).catch(() =>
            Linking.openURL(`https://open.spotify.com/track/${trackId}`)
          );
        }
      } catch (e) {
        Linking.openURL(`spotify:track:${trackId}`).catch(() =>
          Linking.openURL(`https://open.spotify.com/track/${trackId}`)
        );
      }
    } else {
      // Non-premium app users or free Spotify: deep link to Spotify app
      Linking.openURL(`spotify:track:${trackId}`).catch(() =>
        Linking.openURL(`https://open.spotify.com/track/${trackId}`)
      );
    }
  };

  const openPlaylist = (uri: string) => {
    const id = uri.split(':').pop();
    Linking.openURL(`https://open.spotify.com/playlist/${id}`);
  };

  const controlPlayback = async (action: 'play' | 'pause' | 'next' | 'previous') => {
    const token = await getToken();
    await fetch(`${API}/api/spotify/${action}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    setTimeout(fetchPlayback, 500);
  };

  const formatDuration = (ms: number) => {
    const min = Math.floor(ms / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  const curatedForType = CURATED_PLAYLISTS[selectedType] || CURATED_PLAYLISTS['strength'];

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
              Get workout-matched music based on your exercise energy.
            </Text>
            <TouchableOpacity style={styles.connectBtn} onPress={connectSpotify} data-testid="spotify-connect-btn">
              <Ionicons name="musical-notes" size={20} color="#FFF" />
              <Text style={styles.connectBtnText}>Connect with Spotify</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Connected */}
            <View style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.statusRow}>
                <Ionicons name="checkmark-circle" size={20} color="#1DB954" />
                <Text style={[styles.statusName, { color: colors.text }]}>{status.display_name}</Text>
                <TouchableOpacity onPress={disconnectSpotify} data-testid="spotify-disconnect-btn">
                  <Text style={{ color: colors.danger, fontSize: 12 }}>Disconnect</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Now Playing (App Premium + Spotify Premium = in-app controls) */}
            {isAppPremium && status.is_premium && playback?.is_playing && (
              <View style={[styles.nowPlaying, { backgroundColor: '#1DB95420', borderColor: '#1DB954' }]}>
                <Text style={[styles.npLabel, { color: '#1DB954' }]}>Now Playing</Text>
                <Text style={[styles.npTrack, { color: colors.text }]}>{playback.track_name}</Text>
                <Text style={[styles.npArtist, { color: colors.textMuted }]}>{playback.artist}</Text>
                <View style={styles.controls}>
                  <TouchableOpacity onPress={() => controlPlayback('previous')} data-testid="spotify-prev"><Ionicons name="play-skip-back" size={24} color={colors.text} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => controlPlayback(playback.is_playing ? 'pause' : 'play')} data-testid="spotify-play-pause"><Ionicons name={playback.is_playing ? 'pause-circle' : 'play-circle'} size={40} color="#1DB954" /></TouchableOpacity>
                  <TouchableOpacity onPress={() => controlPlayback('next')} data-testid="spotify-next"><Ionicons name="play-skip-forward" size={24} color={colors.text} /></TouchableOpacity>
                </View>
              </View>
            )}

            {/* Premium upsell for non-premium app users */}
            {!isAppPremium && (
              <TouchableOpacity
                style={[styles.premiumBanner, { backgroundColor: `${colors.coin}15`, borderColor: colors.coin }]}
                onPress={() => router.push('/subscription' as any)}
                data-testid="spotify-premium-upsell"
              >
                <Ionicons name="star" size={18} color={colors.coin} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.premiumBannerTitle, { color: colors.coin }]}>Upgrade to FitAssist PRO</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>Get in-app music controls with Spotify Connect</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.coin} />
              </TouchableOpacity>
            )}

            {/* Account type indicator */}
            <View style={[styles.accountHint, { backgroundColor: colors.surface }]}>
              <Ionicons name={isAppPremium ? 'star' : 'open-outline'} size={14} color={isAppPremium ? '#1DB954' : colors.textMuted} />
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                {isAppPremium && status.is_premium
                  ? 'Premium: Songs play via Spotify Connect with in-app controls'
                  : 'Tapping a song opens it in your Spotify app'}
              </Text>
            </View>

            {/* Workout Energy */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Workout Energy</Text>
            <Text style={[styles.sectionDesc, { color: colors.textMuted }]}>Pick your workout type for matched music</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeRow}>
              {WORKOUT_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, { borderColor: colors.border }, selectedType === t && { borderColor: '#1DB954', backgroundColor: '#1DB95420' }]}
                  onPress={() => fetchRecommendations(t)}
                  data-testid={`spotify-type-${t}`}
                >
                  <Text style={[styles.typeLabel, { color: selectedType === t ? '#1DB954' : colors.text }]}>{t.toUpperCase()}</Text>
                  <Text style={[styles.energyLabel, { color: colors.textMuted }]}>{ENERGY_LABELS[t]}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Recommendations */}
            {loadingRecs ? (
              <ActivityIndicator color="#1DB954" style={{ marginTop: 20 }} />
            ) : recommendations.length > 0 ? (
              <View style={styles.trackList}>
                <Text style={[styles.trackListHeader, { color: colors.textSecondary }]}>
                  {recommendations.length} tracks matched for {selectedType}
                </Text>
                {recommendations.map((track) => (
                  <TouchableOpacity
                    key={track.id}
                    style={[styles.trackRow, { borderBottomColor: colors.border }]}
                    onPress={() => playTrack(track.uri, track.id)}
                    data-testid={`spotify-track-${track.id}`}
                  >
                    <View style={[styles.trackIcon, { backgroundColor: '#1DB95420' }]}>
                      <Ionicons name="musical-note" size={16} color="#1DB954" />
                    </View>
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
              <>
                {/* Error / Fallback */}
                {recError && (
                  <View style={[styles.errorBanner, { backgroundColor: `${colors.warning}15`, borderColor: colors.warning }]}>
                    <Ionicons name="alert-circle-outline" size={16} color={colors.warning} />
                    <Text style={{ color: colors.warning, fontSize: 12, flex: 1 }}>{recError}</Text>
                  </View>
                )}

                {/* Curated Playlists */}
                <Text style={[styles.curatedTitle, { color: colors.text }]}>
                  Curated {selectedType.charAt(0).toUpperCase() + selectedType.slice(1)} Playlists
                </Text>
                <Text style={[styles.curatedDesc, { color: colors.textMuted }]}>
                  Open in Spotify for the best {ENERGY_LABELS[selectedType]?.toLowerCase()} workout vibes
                </Text>
                {curatedForType.map((pl, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.playlistCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => openPlaylist(pl.uri)}
                    data-testid={`curated-playlist-${i}`}
                  >
                    <View style={[styles.playlistIcon, { backgroundColor: '#1DB95420' }]}>
                      <Ionicons name="headset" size={22} color="#1DB954" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.playlistName, { color: colors.text }]}>{pl.name}</Text>
                      <Text style={[styles.playlistDesc, { color: colors.textMuted }]}>{pl.description}</Text>
                    </View>
                    <Ionicons name="open-outline" size={18} color="#1DB954" />
                  </TouchableOpacity>
                ))}
              </>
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
  trackListHeader: { fontSize: 12, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  trackRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 0.5, gap: 10 },
  trackIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  trackInfo: { flex: 1 },
  trackName: { fontSize: 14, fontWeight: '600' },
  trackArtist: { fontSize: 12, marginTop: 1 },
  trackDuration: { fontSize: 11 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, borderWidth: 1, marginBottom: 12 },
  curatedTitle: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  curatedDesc: { fontSize: 12, marginBottom: 12 },
  playlistCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  playlistIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  playlistName: { fontSize: 14, fontWeight: '700' },
  playlistDesc: { fontSize: 11, marginTop: 2 },
  accountHint: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 8, marginBottom: 12 },
  premiumBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  premiumBannerTitle: { fontSize: 13, fontWeight: '700' },
});
