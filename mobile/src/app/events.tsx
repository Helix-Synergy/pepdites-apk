import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import axios from 'axios';
import { Calendar } from 'react-native-calendars';

export default function EventsScreen() {
  const colors = Colors.light;
  const [activeFilter, setActiveFilter] = useState('All');
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [markedDates, setMarkedDates] = useState({});

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`${process.env.EXPO_PUBLIC_API_URL}/events`);
      setEvents(response.data);
      
      // Map events to marked dates for calendar
      const marks: any = {};
      response.data.forEach((evt: any) => {
        const dateStr = new Date(evt.date).toISOString().split('T')[0];
        marks[dateStr] = { marked: true, dotColor: colors.primary };
      });
      setMarkedDates(marks);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = events.filter((evt) => {
    const isMatchingDate = new Date(evt.date).toISOString().split('T')[0] === selectedDate;
    
    // Map plural UI filters to singular backend types
    const singularType = activeFilter.replace(/s$/, ''); 
    const isMatchingFilter = activeFilter === 'All' || evt.type === singularType || evt.type === activeFilter;
    
    return isMatchingDate && isMatchingFilter;
  });

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Events & Conferences</Text>
        <TouchableOpacity style={styles.calendarBtn}>
          <Ionicons name="calendar-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterContainer}>
        {['All', 'Conferences', 'Workshops', 'Webinars'].map((filter) => (
          <TouchableOpacity 
            key={filter}
            style={[styles.filterChip, activeFilter === filter && { backgroundColor: colors.secondary }]}
            onPress={() => setActiveFilter(filter)}
          >
            <Text style={[styles.filterText, activeFilter === filter ? { color: '#fff' } : { color: colors.textSecondary }]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.calendarContainer}>
          <Calendar
            current={selectedDate}
            onDayPress={(day: any) => setSelectedDate(day.dateString)}
            markedDates={{
              ...markedDates,
              [selectedDate]: {
                ...(markedDates[selectedDate as keyof typeof markedDates] as any),
                selected: true,
                selectedColor: colors.primary,
              }
            }}
            theme={{
              todayTextColor: colors.primary,
              arrowColor: colors.primary,
              dotColor: colors.primary,
            }}
          />
        </View>

        <Text style={styles.sectionHeading}>Events on {selectedDate}</Text>
        
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : filteredEvents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-clear-outline" size={48} color={colors.textSecondary} />
            <Text style={{ color: colors.textSecondary, marginTop: 12 }}>No events scheduled for this day.</Text>
          </View>
        ) : (
          filteredEvents.map((evt) => (
            <EventCard 
              key={evt._id}
              title={evt.title}
              date={new Date(evt.date).toLocaleDateString()}
              location={evt.location}
              type={evt.type || 'Event'}
              description={evt.description}
              color={colors.backgroundElement}
              accentColor={colors.secondary}
            />
          ))
        )}

        <View style={styles.qrPassSection}>
          <View style={styles.qrPassHeader}>
            <Ionicons name="qr-code-outline" size={32} color={colors.primary} />
            <View style={{ marginLeft: 16 }}>
              <Text style={styles.qrPassTitle}>Your Event Pass</Text>
              <Text style={styles.qrPassSub}>Show this QR at the venue</Text>
            </View>
          </View>
          <TouchableOpacity style={[styles.viewPassBtn, { backgroundColor: colors.primary }]}>
            <Text style={styles.viewPassText}>View Pass</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function EventCard({ title, date, location, type, description, color, accentColor }: { title: string; date: string; location: string; type: string; description?: string; color: string; accentColor: string }) {
  return (
    <View style={[styles.eventCard, { backgroundColor: color }]}>
      <View style={styles.eventImagePlaceholder}>
        <View style={[styles.eventTypeBadge, { backgroundColor: accentColor }]}>
          <Text style={styles.eventTypeText}>{type}</Text>
        </View>
      </View>
      <View style={styles.eventInfo}>
        <Text style={styles.eventTitle}>{title}</Text>
        {description && <Text style={{ color: '#60646C', marginBottom: 12, fontSize: 14 }}>{description}</Text>}
        <View style={styles.eventMetaRow}>
          <Ionicons name="calendar-clear-outline" size={16} color="#60646C" />
          <Text style={styles.eventMetaText}>{date}</Text>
        </View>
        <View style={styles.eventMetaRow}>
          <Ionicons name="location-outline" size={16} color="#60646C" />
          <Text style={styles.eventMetaText}>{location}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  calendarBtn: {
    padding: 8,
    backgroundColor: '#F0F0F3',
    borderRadius: 20,
  },
  filterScroll: {
    height: 50,
    marginBottom: 10,
  },
  filterContainer: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 10,
    backgroundColor: '#F0F0F3',
    justifyContent: 'center',
  },
  filterText: {
    fontWeight: '600',
    fontSize: 14,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  calendarContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E0E1E6',
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1a1a1a',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#F0F0F3',
    borderRadius: 16,
    marginBottom: 20,
  },
  eventCard: {
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
  },
  eventImagePlaceholder: {
    height: 140,
    backgroundColor: '#E0E1E6',
    padding: 12,
    alignItems: 'flex-start',
  },
  eventTypeBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  eventTypeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  eventInfo: {
    padding: 16,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1a1a1a',
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  eventMetaText: {
    marginLeft: 8,
    color: '#60646C',
    fontSize: 14,
  },
  qrPassSection: {
    marginTop: 10,
    padding: 20,
    backgroundColor: '#F0F0F3',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E1E6',
    borderStyle: 'dashed',
  },
  qrPassHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  qrPassTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  qrPassSub: {
    color: '#60646C',
    fontSize: 14,
  },
  viewPassBtn: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewPassText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  }
});
