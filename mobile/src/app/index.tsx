import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';

export default function HomeScreen() {
  const colors = Colors.light;
  const router = useRouter();
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');

  const featuredServices = [
    { id: '1', title: 'Academic Workshops', icon: 'school-outline', color: colors.primary },
    { id: '2', title: 'Corporate Research Support', icon: 'business-outline', color: colors.secondary },
    { id: '3', title: 'Specialized Training', icon: 'ribbon-outline', color: colors.accent },
  ];

  const quickActions = [
    { id: '1', title: 'Services', icon: 'briefcase-outline', color: colors.primary, onPress: () => router.push('/services') },
    { id: '2', title: 'Join Us', icon: 'person-add-outline', color: colors.secondary, onPress: () => router.push('/register') },
    { id: '3', title: 'Events', icon: 'calendar-outline', color: colors.accent, onPress: () => router.push('/events') },
    { id: '4', title: 'Career', icon: 'compass-outline', color: '#10B981', onPress: () => alert('Career center coming soon!') },
  ];

  const filteredServices = featuredServices.filter(service => 
    service.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredActions = quickActions.filter(action =>
    action.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header / Greeting */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>Good Morning,</Text>
            <Text style={[styles.userName, { color: colors.primary }]}>{user?.name || 'Student'}</Text>
          </View>
          <TouchableOpacity style={styles.notificationBtn}>
            <Ionicons name="notifications-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={[styles.searchContainer, { backgroundColor: colors.backgroundElement }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            placeholder="Search services, events..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.text }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Banner Slider Placeholder */}
        <View style={[styles.banner, { backgroundColor: colors.secondary }]}>
          <Text style={styles.bannerText}>Welcome to Peptides Knowledge Park</Text>
          <Text style={styles.bannerSubtext}>Explore learning and research opportunities</Text>
        </View>

        {/* Quick Actions */}
        {filteredActions.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
            <View style={styles.quickActionsContainer}>
              {filteredActions.map(action => (
                <ActionCard key={action.id} icon={action.icon} title={action.title} color={action.color} onPress={action.onPress} />
              ))}
            </View>
          </>
        )}

        {/* Featured Services */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Our Services</Text>
          <TouchableOpacity onPress={() => router.push('/services')}>
            <Text style={{ color: colors.primary, fontWeight: '600' }}>See All</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {filteredServices.length > 0 ? (
            filteredServices.map(service => (
              <ServiceCard 
                key={service.id}
                title={service.title} 
                icon={service.icon} 
                iconColor={service.color}
                bgColor={colors.backgroundElement} 
                textColor={colors.text} 
                onPress={() => router.push('/services')}
              />
            ))
          ) : (
            <Text style={{ color: colors.textSecondary, marginLeft: 20, fontStyle: 'italic' }}>
              No services found matching "{searchQuery}"
            </Text>
          )}
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionCard({ icon, title, color, onPress }: { icon: any; title: string; color: string; onPress?: () => void }) {
  return (
    <TouchableOpacity style={styles.actionCard} onPress={onPress}>
      <View style={[styles.actionIconContainer, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
    </TouchableOpacity>
  );
}

function ServiceCard({ title, icon, iconColor, bgColor, textColor, onPress }: { title: string; icon: any; iconColor: string; bgColor: string; textColor: string; onPress?: () => void }) {
  return (
    <TouchableOpacity style={[styles.serviceCard, { backgroundColor: bgColor }]} onPress={onPress}>
      <View style={[styles.serviceIconContainer, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={icon} size={40} color={iconColor} />
      </View>
      <View style={styles.serviceInfo}>
        <Text style={[styles.serviceTitle, { color: textColor }]}>{title}</Text>
        <Text style={styles.serviceAction}>View Details <Ionicons name="arrow-forward" size={12} /></Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 16,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  notificationBtn: {
    padding: 8,
    backgroundColor: '#F0F0F3',
    borderRadius: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    marginBottom: 24,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  banner: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    justifyContent: 'center',
  },
  bannerText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  bannerSubtext: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.9,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  actionCard: {
    alignItems: 'center',
    width: '22%',
  },
  actionIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  horizontalScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  serviceCard: {
    width: 200,
    borderRadius: 16,
    marginRight: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0E1E6',
  },
  serviceIconContainer: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceInfo: {
    padding: 16,
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  serviceAction: {
    fontSize: 14,
    color: '#0EA5A4',
    fontWeight: '500',
  },
});
