import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Image, ActivityIndicator, Alert, SafeAreaView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '../../src/store/themeStore';

export default function CommunityScreen() {
  const { user, getToken } = useAuth();
  const { colors } = useThemeStore();
  const [activeTab, setActiveTab] = useState<'feed' | 'friends' | 'find'>('feed');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [refreshFeedTrigger, setRefreshFeedTrigger] = useState(0);

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Community</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.centerContent}>
          <Ionicons name="people-outline" size={64} color={colors.textMuted} />
          <Text style={[styles.loginTitle, { color: colors.text }]}>Join the Community</Text>
          <Text style={[styles.loginSubtitle, { color: colors.textMuted }]}>Sign in to find friends, share progress, and compete!</Text>
          <TouchableOpacity 
            style={[styles.loginButton, { backgroundColor: colors.accent }]}
            onPress={() => router.push('/auth/login' as any)}
          >
            <Text style={styles.loginButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Community</Text>
        <TouchableOpacity onPress={() => setShowCreatePost(true)}>
             <Ionicons name="create-outline" size={24} color={colors.accent} />
        </TouchableOpacity>
      </View>

      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'feed' && styles.activeTab]}
          onPress={() => setActiveTab('feed')}
        >
          <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === 'feed' && { color: colors.accent }]}>Feed</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'friends' && styles.activeTab]}
          onPress={() => setActiveTab('friends')}
        >
          <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === 'friends' && { color: colors.accent }]}>Friends</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'find' && styles.activeTab]}
          onPress={() => setActiveTab('find')}
        >
          <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === 'find' && { color: colors.accent }]}>Find</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {activeTab === 'feed' && <FeedList getToken={getToken} refreshTrigger={refreshFeedTrigger} colors={colors} />}
        {activeTab === 'friends' && <FriendsList getToken={getToken} colors={colors} />}
        {activeTab === 'find' && <FindPeople getToken={getToken} colors={colors} />}
      </View>
      
      <CreatePostModal 
        visible={showCreatePost} 
        onClose={() => setShowCreatePost(false)} 
        getToken={getToken}
        colors={colors}
        onPostCreated={() => {
            setShowCreatePost(false);
            setRefreshFeedTrigger(prev => prev + 1);
            setActiveTab('feed');
        }}
      />
    </SafeAreaView>
  );
}

function FeedList({ getToken, refreshTrigger, colors }: { getToken: any, refreshTrigger: number, colors: any }) {
    const [posts, setPosts] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchFeed = async () => {
        setLoading(true);
        const token = await getToken();
        if (!token) return;
        try {
            const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/social/feed`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                setPosts(await res.json());
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchFeed(); }, [refreshTrigger]);

    const handleLike = async (postId: string) => {
        setPosts(posts.map(p => {
            if (p.id === postId) {
                const isLiked = !p.is_liked_by_me;
                return {
                    ...p,
                    is_liked_by_me: isLiked,
                    likes_count: isLiked ? p.likes_count + 1 : p.likes_count - 1
                };
            }
            return p;
        }));

        const token = await getToken();
        try {
            await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/social/posts/${postId}/like`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (e) {
            console.error(e);
        }
    };

    if (loading && posts.length === 0) return <ActivityIndicator color={colors.accent} style={{marginTop: 20}} />;
    
    if (posts.length === 0) return (
        <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>No posts yet. Add friends to see their updates!</Text>
        </View>
    );

    return (
        <FlatList
            data={posts}
            keyExtractor={item => item.id}
            refreshing={loading}
            onRefresh={fetchFeed}
            renderItem={({ item }) => (
                <View style={[styles.postCard, { backgroundColor: colors.surface }]}>
                    <View style={styles.postHeader}>
                        <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surfaceLight }]}>
                            <Text style={[styles.avatarText, { color: colors.text }]}>{item.username[0].toUpperCase()}</Text>
                        </View>
                        <View>
                            <Text style={[styles.username, { color: colors.text }]}>{item.username}</Text>
                            <Text style={[styles.timestamp, { color: colors.textMuted }]}>{new Date(item.created_at).toLocaleDateString()}</Text>
                        </View>
                    </View>

                    {/* Visual Workout Card */}
                    {item.workout_data ? (
                      <View style={[feedStyles.workoutSummary, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
                        <View style={feedStyles.summaryHeader}>
                          <Text style={[feedStyles.summaryType, { color: colors.accent }]}>{item.workout_data.workout_type?.toUpperCase()}</Text>
                          <Text style={[feedStyles.summaryDuration, { color: colors.textMuted }]}>{item.workout_data.duration} min</Text>
                        </View>
                        <View style={feedStyles.summaryStats}>
                          {item.workout_data.calories_burned > 0 && (
                            <View style={feedStyles.summaryStatItem}>
                              <Ionicons name="flame" size={14} color={colors.danger} />
                              <Text style={[feedStyles.summaryStatVal, { color: colors.text }]}>{item.workout_data.calories_burned}</Text>
                              <Text style={[feedStyles.summaryStatLabel, { color: colors.textMuted }]}>cal</Text>
                            </View>
                          )}
                          <View style={feedStyles.summaryStatItem}>
                            <Ionicons name="barbell" size={14} color={colors.accent} />
                            <Text style={[feedStyles.summaryStatVal, { color: colors.text }]}>{item.workout_data.exercise_count}</Text>
                            <Text style={[feedStyles.summaryStatLabel, { color: colors.textMuted }]}>exercises</Text>
                          </View>
                          {item.workout_data.coins_earned > 0 && (
                            <View style={feedStyles.summaryStatItem}>
                              <Ionicons name="cash" size={14} color={colors.coin} />
                              <Text style={[feedStyles.summaryStatVal, { color: colors.text }]}>+{item.workout_data.coins_earned}</Text>
                              <Text style={[feedStyles.summaryStatLabel, { color: colors.textMuted }]}>coins</Text>
                            </View>
                          )}
                        </View>
                        {item.workout_data.muscle_groups?.length > 0 && (
                          <View style={feedStyles.summaryMuscles}>
                            {item.workout_data.muscle_groups.slice(0, 4).map((mg: string) => (
                              <View key={mg} style={[feedStyles.summaryChip, { backgroundColor: colors.surface }]}>
                                <Text style={[feedStyles.summaryChipText, { color: colors.textSecondary }]}>{mg}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    ) : null}

                    <Text style={[styles.postContent, { color: colors.text }]}>{item.content}</Text>
                    <View style={styles.postActions}>
                        <TouchableOpacity 
                            style={styles.actionButton}
                            onPress={() => handleLike(item.id)}
                        >
                            <Ionicons 
                                name={item.is_liked_by_me ? "heart" : "heart-outline"} 
                                size={20} 
                                color={item.is_liked_by_me ? colors.danger : colors.textMuted} 
                            />
                            <Text style={[styles.actionText, { color: colors.textMuted }, item.is_liked_by_me && {color: colors.danger}]}>
                                {item.likes_count}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
            contentContainerStyle={styles.listContent}
        />
    );
}

function FriendsList({ getToken, colors }: { getToken: any, colors: any }) {
  const [friends, setFriends] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    setLoading(true);
    const token = await getToken();
    try {
        const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/social/friends`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
            setFriends(await res.json());
        }
    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  if (loading) return <ActivityIndicator color={colors.accent} style={{ marginTop: 20 }} />;

  if (friends.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>No friends yet. Go find some!</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={friends}
      keyExtractor={(item) => item.username}
      renderItem={({ item }) => (
        <View style={[styles.userCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surfaceLight }]}>
            <Text style={[styles.avatarText, { color: colors.text }]}>{item.username[0].toUpperCase()}</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.username, { color: colors.text }]}>{item.username}</Text>
            <Text style={[styles.userStats, { color: colors.textMuted }]}>{item.fit_coins} Coins - {item.streak_days} Day Streak</Text>
          </View>
        </View>
      )}
      contentContainerStyle={styles.listContent}
    />
  );
}

function FindPeople({ getToken, colors }: { getToken: any, colors: any }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (query.length < 3) return;
    setLoading(true);
    const token = await getToken();
    try {
        const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/social/search?q=${query}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
            setResults(await res.json());
        }
    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  const addFriend = async (username: string) => {
      const token = await getToken();
      try {
        const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/social/friends/${username}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
            Alert.alert('Success', 'Friend added!');
        } else {
            const data = await res.json();
            Alert.alert('Error', data.detail || 'Failed to add friend');
        }
      } catch (err) {
          Alert.alert('Error', 'Failed to add friend');
      }
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.searchContainer}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
          placeholder="Search username..."
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
        />
        <TouchableOpacity style={[styles.searchButton, { backgroundColor: colors.accent }]} onPress={handleSearch}>
          <Ionicons name="search" size={20} color="#121212" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.username}
          renderItem={({ item }) => (
            <View style={[styles.userCard, { backgroundColor: colors.surface }]}>
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surfaceLight }]}>
                <Text style={[styles.avatarText, { color: colors.text }]}>{item.username[0].toUpperCase()}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={[styles.username, { color: colors.text }]}>{item.username}</Text>
              </View>
              <TouchableOpacity 
                style={[styles.addButton, { backgroundColor: colors.accent }]}
                onPress={() => addFriend(item.username)}
              >
                <Ionicons name="person-add" size={16} color="#121212" />
                <Text style={styles.addButtonText}>Add</Text>
              </TouchableOpacity>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            results.length === 0 && query.length > 0 ? (
                <Text style={[styles.emptyText, { marginTop: 20, textAlign: 'center', color: colors.textMuted }]}>No users found</Text>
            ) : null
          }
        />
      )}
    </View>
  );
}

function CreatePostModal({ visible, onClose, getToken, colors, onPostCreated }: any) {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);

    const handlePost = async () => {
        if (!content.trim()) return;
        setLoading(true);
        const token = await getToken();
        try {
            const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/social/posts`, {
                method: 'POST',
                headers: { 
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ content })
            });
            if (res.ok) {
                setContent('');
                onPostCreated();
            }
        } catch (e) {
            Alert.alert('Error', 'Failed to post');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>New Post</Text>
                    <TextInput
                        style={[styles.postInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                        placeholder="Share your progress..."
                        placeholderTextColor={colors.textMuted}
                        multiline
                        value={content}
                        onChangeText={setContent}
                    />
                    <View style={styles.modalButtons}>
                        <TouchableOpacity style={[styles.cancelButton, { backgroundColor: colors.surfaceLight }]} onPress={onClose}>
                            <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.postButton, { backgroundColor: colors.accent }, loading && {opacity: 0.7}]} 
                            onPress={handlePost}
                            disabled={loading}
                        >
                            <Text style={styles.postButtonText}>{loading ? 'Posting...' : 'Post'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  backButton: {
    padding: 4,
  },
  loginTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  loginSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
  },
  loginButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  loginButtonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#4ECDC4',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#4ECDC4',
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  searchButton: {
    width: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  postCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  userStats: {
    fontSize: 12,
    marginTop: 2,
  },
  timestamp: {
    fontSize: 12,
  },
  postContent: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  postActions: {
    flexDirection: 'row',
    gap: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontSize: 14,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    color: '#121212',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  postInput: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontWeight: 'bold',
  },
  postButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  postButtonText: {
    color: '#121212',
    fontWeight: 'bold',
  },
});

const feedStyles = StyleSheet.create({
  workoutSummary: { borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  summaryType: { fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  summaryDuration: { fontSize: 12 },
  summaryStats: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  summaryStatItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  summaryStatVal: { fontSize: 14, fontWeight: '700' },
  summaryStatLabel: { fontSize: 11 },
  summaryMuscles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  summaryChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  summaryChipText: { fontSize: 10, fontWeight: '600' },
});
