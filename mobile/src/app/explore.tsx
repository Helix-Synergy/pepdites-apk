import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import axios from 'axios';

export default function ExploreScreen() {
  const colors = Colors.light;
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLabServices();
  }, []);

  const fetchLabServices = async () => {
    try {
      const response = await axios.get(`${process.env.EXPO_PUBLIC_API_URL}/lab`);
      setServices(response.data);
    } catch (error) {
      console.error('Error fetching lab services:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Lab Services</Text>
      </View>
      
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.sectionHeading}>Available Services</Text>
        
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : services.length === 0 ? (
          <Text style={{ color: colors.textSecondary }}>No lab services available.</Text>
        ) : (
          services.map(service => (
            <View key={service._id} style={[styles.serviceCard, { backgroundColor: colors.backgroundElement }]}>
              <View style={[styles.iconContainer, { backgroundColor: colors.secondary + '20' }]}>
                <Ionicons name="flask-outline" size={32} color={colors.secondary} />
              </View>
              <View style={styles.serviceInfo}>
                <Text style={styles.serviceTitle}>{service.name}</Text>
                <Text style={styles.serviceDesc}>{service.description}</Text>
                <Text style={styles.servicePrice}>${service.price} • {service.estimatedTime}</Text>
              </View>
              <TouchableOpacity style={styles.requestBtn}>
                <Ionicons name="arrow-forward-outline" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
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
    fontSize: 28,
    fontWeight: 'bold',
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1a1a1a',
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 16,
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#1a1a1a'
  },
  serviceDesc: {
    fontSize: 14,
    color: '#60646C',
    marginBottom: 6,
  },
  servicePrice: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1E3A8A'
  },
  requestBtn: {
    padding: 8,
  }
});
