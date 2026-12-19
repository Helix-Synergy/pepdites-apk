import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import axios from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';

export default function ProfileScreen() {
  const colors = Colors.light;
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, token, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  useFocusEffect(
    React.useCallback(() => {
      const loadHistory = async () => {
        if (!user?.email) return;
        try {
          const res = await axios.get(`${process.env.EXPO_PUBLIC_API_URL}/auth/history/${encodeURIComponent(user.email)}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data.success) {
            setHistory(res.data.history);
          }
        } catch (error) {
          console.error('Error loading history from DB', error);
        } finally {
          setLoading(false);
        }
      };
      loadHistory();
    }, [user?.email, token])
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.primary }]}>Profile</Text>
          <TouchableOpacity style={styles.settingsBtn}>
            <Ionicons name="settings-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.profileSection}>
          <View style={[styles.avatarPlaceholder, { backgroundColor: colors.backgroundElement }]}>
            <Ionicons name="person" size={40} color={colors.textSecondary} />
          </View>
          <Text style={styles.name}>{user?.name || 'My Device'}</Text>
          <Text style={styles.role}>{user?.email || 'Local History Viewer'}</Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>My Registrations</Text>
        
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : history.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={40} color={colors.textSecondary} />
            <Text style={styles.emptyStateText}>You haven't registered for anything yet.</Text>
          </View>
        ) : (
          history.map((item, index) => (
            <View key={index} style={[styles.historyCard, { backgroundColor: colors.backgroundElement }]}>
              <View style={styles.historyHeader}>
                <Text style={styles.historyType}>{item.type.toUpperCase()}</Text>
                <Text style={styles.historyDate}>{new Date(item.date).toLocaleDateString()}</Text>
              </View>
              <Text style={styles.historyName}>{item.name}</Text>
              <View style={styles.historyFooter}>
                <Text style={styles.historyAmount}>₹{item.amount}</Text>
                <Text style={styles.historyStatus}>Order ID: {item.id ? item.id.substring(0,8) + '...' : 'N/A'}</Text>
              </View>
            </View>
          ))
        )}

        <View style={styles.menuSection}>
          <MenuItem icon="cloud-download-outline" title="Downloads" color={colors.primary} bgColor={colors.backgroundElement} />
          <TouchableOpacity style={[styles.menuItem, { backgroundColor: '#ef444415' }]} onPress={handleLogout}>
            <View style={[styles.menuIconContainer, { backgroundColor: '#ef444420' }]}>
              <Ionicons name="log-out-outline" size={22} color="#ef4444" />
            </View>
            <Text style={[styles.menuTitle, { color: '#ef4444' }]}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ icon, title, color, bgColor }: any) {
  return (
    <TouchableOpacity style={[styles.menuItem, { backgroundColor: bgColor }]}>
      <View style={[styles.menuIconContainer, { backgroundColor: '#fff' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.menuTitle, { color: '#1a1a1a' }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={20} color="#B0B4BA" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  headerTitle: { fontSize: 26, fontWeight: 'bold' },
  settingsBtn: { padding: 8, backgroundColor: '#F0F0F3', borderRadius: 20 },
  container: { padding: 20 },
  profileSection: { alignItems: 'center', marginBottom: 32 },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  name: { fontSize: 22, fontWeight: 'bold', marginBottom: 4, color: '#1a1a1a' },
  role: { fontSize: 16, color: '#60646C', marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  emptyState: { alignItems: 'center', padding: 20, marginBottom: 20 },
  emptyStateText: { marginTop: 10, color: '#60646C' },
  historyCard: { padding: 16, borderRadius: 12, marginBottom: 12 },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  historyType: { fontWeight: 'bold', color: '#0EA5A4' },
  historyDate: { color: '#60646C', fontSize: 12 },
  historyName: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  historyFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  historyAmount: { fontWeight: 'bold' },
  historyStatus: { fontSize: 12, color: '#60646C' },
  menuSection: { marginTop: 24, gap: 12 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16 },
  menuIconContainer: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  menuTitle: { flex: 1, marginLeft: 16, fontSize: 16, fontWeight: '600' },
});
