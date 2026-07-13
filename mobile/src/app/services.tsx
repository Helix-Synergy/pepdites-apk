import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Modal, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import axios from 'axios';

const servicesList = [
  { id: '1', title: 'Academic Workshops', description: 'Expert-led workshops designed to enhance your academic skills.', icon: 'school-outline' },
  { id: '2', title: 'Corporate Research Support', description: 'Comprehensive research support and consultancy.', icon: 'business-outline' },
  { id: '3', title: 'Specialized Training', description: 'Targeted training programs for specific industry tools.', icon: 'ribbon-outline' },
  { id: '4', title: 'Career Guidance', description: 'Professional advice and mentoring for students.', icon: 'compass-outline' },
];

const phoneNumber = '+917997040959';
const whatsappNumber = '+917997040959';

export default function ServicesScreen() {
  const colors = Colors.light;
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });

  const handleCall = () => Linking.openURL(`tel:${phoneNumber}`);
  const handleWhatsApp = () => {
    Linking.openURL(`whatsapp://send?phone=${whatsappNumber}&text=Hello, I would like to inquire about your services.`)
      .catch(() => alert('Make sure WhatsApp is installed on your device'));
  };

  const submitInquiry = async () => {
    if (!formData.name || !formData.email || !formData.message) {
      alert('Please fill Name, Email and Message.');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/contact`, {
        ...formData,
        source: 'MobileApp'
      });
      alert('Inquiry sent successfully!');
      setModalVisible(false);
      setFormData({ name: '', email: '', phone: '', message: '' });
    } catch (error) {
      alert('Failed to send inquiry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Our Services</Text>
        <Text style={{ color: colors.textSecondary, marginTop: 4 }}>Discover how Peptides Knowledge Park can support you.</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Global Inquiry Button */}
        <TouchableOpacity style={[styles.inquiryBtn, { backgroundColor: colors.accent }]} onPress={() => setModalVisible(true)}>
          <Ionicons name="mail-open-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.inquiryBtnText}>Send an Inquiry</Text>
        </TouchableOpacity>

        {servicesList.map((service) => (
          <View key={service.id} style={[styles.serviceCard, { backgroundColor: colors.backgroundElement }]}>
            <View style={styles.serviceHeader}>
              <View style={[styles.iconContainer, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name={service.icon as any} size={28} color={colors.primary} />
              </View>
              <View style={styles.serviceTitleContainer}>
                <Text style={[styles.serviceTitle, { color: colors.text }]}>{service.title}</Text>
              </View>
            </View>
            <Text style={[styles.serviceDesc, { color: colors.textSecondary }]}>{service.description}</Text>
            
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
                <Ionicons name="call" size={18} color="#fff" />
                <Text style={styles.btnText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.whatsappBtn} onPress={handleWhatsApp}>
                <Ionicons name="logo-whatsapp" size={18} color="#fff" />
                <Text style={styles.btnText}>WhatsApp</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Inquiry Modal */}
      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Service Inquiry</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            
            <TextInput style={styles.input} placeholder="Your Name *" value={formData.name} onChangeText={t => setFormData({...formData, name: t})} />
            <TextInput style={styles.input} placeholder="Email Address *" value={formData.email} onChangeText={t => setFormData({...formData, email: t})} keyboardType="email-address" />
            <TextInput style={styles.input} placeholder="Phone Number" value={formData.phone} onChangeText={t => setFormData({...formData, phone: t})} keyboardType="phone-pad" />
            <TextInput style={[styles.input, { height: 100, textAlignVertical: 'top' }]} placeholder="How can we help you? *" multiline={true} value={formData.message} onChangeText={t => setFormData({...formData, message: t})} />

            <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.primary }]} onPress={submitInquiry} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Submit Inquiry</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  headerTitle: { fontSize: 28, fontWeight: 'bold' },
  container: { padding: 20, paddingBottom: 40 },
  inquiryBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 14, borderRadius: 12, marginBottom: 20 },
  inquiryBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  serviceCard: { borderRadius: 16, padding: 20, marginBottom: 20, elevation: 2 },
  serviceHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconContainer: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  serviceTitleContainer: { flex: 1 },
  serviceTitle: { fontSize: 18, fontWeight: 'bold' },
  serviceDesc: { fontSize: 14, lineHeight: 22, marginBottom: 20 },
  actionButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  callBtn: { flex: 1, flexDirection: 'row', backgroundColor: '#0EA5A4', paddingVertical: 12, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  whatsappBtn: { flex: 1, flexDirection: 'row', backgroundColor: '#25D366', paddingVertical: 12, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  btnText: { color: '#fff', fontWeight: 'bold', marginLeft: 8, fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold' },
  input: { backgroundColor: '#F0F0F3', borderRadius: 12, padding: 16, marginBottom: 16, fontSize: 16 },
  submitBtn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
