import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

export default function RegisterScreen() {
  const colors = Colors.light;
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'student' | 'faculty'>('student');
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    qualification: '', // for student
    college: '',
    specialization: '', // for faculty
  });

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.firstName || !formData.email || !formData.phone) {
      alert('Please fill all mandatory fields (Name, Email, Phone).');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        type: activeTab,
        formData: formData,
        amount: activeTab === 'student' ? 500 : 1000, // Example amounts
        source: 'MobileApp'
      };

      const response = await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/payment/create-payment-link`, payload);
      
      if (response.data.success && response.data.short_url) {
        // Save form submission to local history
        const historyItem = {
          id: response.data.paymentLinkId,
          type: activeTab,
          name: `${formData.firstName} ${formData.lastName}`,
          amount: payload.amount,
          date: new Date().toISOString(),
          status: 'Pending'
        };
        
        const existingStr = await AsyncStorage.getItem('user_history');
        const existing = existingStr ? JSON.parse(existingStr) : [];
        await AsyncStorage.setItem('user_history', JSON.stringify([historyItem, ...existing]));

        // Open Razorpay in browser
        const result = await WebBrowser.openBrowserAsync(response.data.short_url);
        
        // Return to profile to check status
        router.replace('/profile');
      } else {
        alert('Failed to generate payment link');
      }
    } catch (error) {
      console.error(error);
      alert('Network error. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Join Us</Text>
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'student' && { backgroundColor: colors.primary }]}
          onPress={() => setActiveTab('student')}
        >
          <Text style={[styles.tabText, activeTab === 'student' ? { color: '#fff' } : { color: colors.textSecondary }]}>Student</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'faculty' && { backgroundColor: colors.primary }]}
          onPress={() => setActiveTab('faculty')}
        >
          <Text style={[styles.tabText, activeTab === 'faculty' ? { color: '#fff' } : { color: colors.textSecondary }]}>Faculty</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.formGroup}>
          <Text style={styles.label}>First Name *</Text>
          <TextInput 
            style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]} 
            value={formData.firstName}
            onChangeText={(val) => handleChange('firstName', val)}
            placeholder="John"
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Last Name</Text>
          <TextInput 
            style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]} 
            value={formData.lastName}
            onChangeText={(val) => handleChange('lastName', val)}
            placeholder="Doe"
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Email Address *</Text>
          <TextInput 
            style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]} 
            value={formData.email}
            onChangeText={(val) => handleChange('email', val)}
            placeholder="john@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Phone Number *</Text>
          <TextInput 
            style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]} 
            value={formData.phone}
            onChangeText={(val) => handleChange('phone', val)}
            placeholder="+91..."
            keyboardType="phone-pad"
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Institution / College</Text>
          <TextInput 
            style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]} 
            value={formData.college}
            onChangeText={(val) => handleChange('college', val)}
            placeholder="University Name"
          />
        </View>

        {activeTab === 'student' ? (
          <View style={styles.formGroup}>
            <Text style={styles.label}>Qualification</Text>
            <TextInput 
              style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]} 
              value={formData.qualification}
              onChangeText={(val) => handleChange('qualification', val)}
              placeholder="e.g. B.Tech, M.Sc"
            />
          </View>
        ) : (
          <View style={styles.formGroup}>
            <Text style={styles.label}>Specialization</Text>
            <TextInput 
              style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]} 
              value={formData.specialization}
              onChangeText={(val) => handleChange('specialization', val)}
              placeholder="e.g. Bioinformatics"
            />
          </View>
        )}

        <View style={styles.feeContainer}>
          <Text style={styles.feeLabel}>Registration Fee</Text>
          <Text style={[styles.feeAmount, { color: colors.primary }]}>₹{activeTab === 'student' ? '500' : '1000'}</Text>
        </View>

        <TouchableOpacity 
          style={[styles.submitBtn, { backgroundColor: colors.primary }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>Proceed to Payment</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
  backBtn: { marginRight: 15 },
  headerTitle: { fontSize: 24, fontWeight: 'bold' },
  tabsContainer: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 10 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8, backgroundColor: '#F0F0F3', marginHorizontal: 4 },
  tabText: { fontWeight: '600', fontSize: 16 },
  container: { padding: 20, paddingBottom: 60 },
  formGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '500', color: '#60646C', marginBottom: 6 },
  input: { borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  feeContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#E0F2F1', borderRadius: 12, marginVertical: 20 },
  feeLabel: { fontSize: 16, fontWeight: '600', color: '#00695C' },
  feeAmount: { fontSize: 24, fontWeight: 'bold' },
  submitBtn: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  submitBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});
