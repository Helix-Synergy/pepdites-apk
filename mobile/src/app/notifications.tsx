import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

export default function NotificationsScreen() {
  const colors = Colors.light;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Notifications</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <NotificationItem 
          title="New Course Available" 
          message="Advanced Peptides Lab techniques is now open for enrollment."
          time="2 hours ago"
          isUnread={true}
          icon="book"
          color={colors.primary}
          bgColor={colors.backgroundElement}
        />
        <NotificationItem 
          title="Workshop Reminder" 
          message="Don't forget the Global Symposium tomorrow at 10 AM."
          time="1 day ago"
          isUnread={false}
          icon="calendar"
          color={colors.secondary}
          bgColor={colors.backgroundElement}
        />
        <NotificationItem 
          title="Profile Approved" 
          message="Your research scholar profile has been successfully verified."
          time="3 days ago"
          isUnread={false}
          icon="checkmark-circle"
          color="#10B981"
          bgColor={colors.backgroundElement}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function NotificationItem({ title, message, time, isUnread, icon, color, bgColor }: any) {
  return (
    <View style={[styles.notificationCard, { backgroundColor: bgColor }, isUnread && styles.unreadCard]}>
      <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
      {isUnread && <View style={[styles.unreadDot, { backgroundColor: color }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  container: {
    padding: 20,
  },
  notificationCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#1E3A8A',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    marginLeft: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    color: '#60646C',
    marginBottom: 8,
  },
  time: {
    fontSize: 12,
    color: '#B0B4BA',
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 8,
  }
});
