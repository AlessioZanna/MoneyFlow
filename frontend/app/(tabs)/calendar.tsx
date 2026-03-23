import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, DateData } from 'react-native-calendars';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../src/store/useStore';
import { COLORS, SHADOWS, SPACING, BORDER_RADIUS } from '../../src/utils/theme';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { Subscription } from '../../src/types';

const SUBSCRIPTION_ICONS = [
  { name: 'credit-card', label: 'Carta' },
  { name: 'home', label: 'Casa' },
  { name: 'wifi', label: 'Internet' },
  { name: 'smartphone', label: 'Telefono' },
  { name: 'tv', label: 'TV' },
  { name: 'music', label: 'Musica' },
  { name: 'zap', label: 'Energia' },
  { name: 'droplet', label: 'Acqua' },
];

export default function CalendarScreen() {
  const { subscriptions, transactions, addSubscription, updateSubscription, deleteSubscription, initializeData } =
    useStore();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    day_of_month: '',
    icon: 'credit-card',
    color: COLORS.primary,
  });
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await initializeData();
    setRefreshing(false);
  }, []);

  // Create marked dates from subscriptions and transactions
  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    const currentMonth = selectedDate.substring(0, 7);

    // Mark subscription days
    subscriptions.forEach((sub) => {
      const day = String(sub.day_of_month).padStart(2, '0');
      const dateKey = `${currentMonth}-${day}`;
      marks[dateKey] = {
        marked: true,
        dotColor: sub.color || COLORS.accent,
      };
    });

    // Mark transaction days
    transactions.forEach((tx) => {
      if (marks[tx.date]) {
        marks[tx.date].dots = [
          ...(marks[tx.date].dots || [{ color: marks[tx.date].dotColor }]),
          { color: COLORS.warning },
        ];
        marks[tx.date].marked = true;
      } else {
        marks[tx.date] = {
          marked: true,
          dotColor: COLORS.warning,
        };
      }
    });

    // Mark selected date
    if (marks[selectedDate]) {
      marks[selectedDate].selected = true;
      marks[selectedDate].selectedColor = COLORS.primary;
    } else {
      marks[selectedDate] = {
        selected: true,
        selectedColor: COLORS.primary,
      };
    }

    return marks;
  }, [subscriptions, transactions, selectedDate]);

  const handleDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
  };

  const openAddModal = () => {
    setEditingSubscription(null);
    setFormData({
      name: '',
      amount: '',
      day_of_month: '',
      icon: 'credit-card',
      color: COLORS.primary,
    });
    setShowAddModal(true);
  };

  const openEditModal = (sub: Subscription) => {
    setEditingSubscription(sub);
    setFormData({
      name: sub.name,
      amount: String(sub.amount),
      day_of_month: String(sub.day_of_month),
      icon: sub.icon || 'credit-card',
      color: sub.color || COLORS.primary,
    });
    setShowAddModal(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.amount || !formData.day_of_month) {
      Alert.alert('Errore', 'Compila tutti i campi');
      return;
    }

    const day = parseInt(formData.day_of_month);
    if (day < 1 || day > 31) {
      Alert.alert('Errore', 'Giorno non valido (1-31)');
      return;
    }

    const data = {
      name: formData.name,
      amount: parseFloat(formData.amount),
      day_of_month: day,
      category: 'subscription',
      icon: formData.icon,
      color: formData.color,
    };

    if (editingSubscription) {
      await updateSubscription(editingSubscription.id, data);
    } else {
      await addSubscription(data);
    }

    setShowAddModal(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Elimina Abbonamento', 'Sei sicuro di voler eliminare questo abbonamento?', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: () => deleteSubscription(id) },
    ]);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  // Get expenses for selected day
  const selectedDayTransactions = transactions.filter((tx) => tx.date === selectedDate);
  const selectedDaySubscriptions = subscriptions.filter(
    (sub) => sub.day_of_month === parseInt(selectedDate.split('-')[2])
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Calendario</Text>
          <Text style={styles.headerSubtitle}>Abbonamenti e Spese</Text>
        </View>

        {/* Calendar */}
        <View style={styles.calendarContainer}>
          <Calendar
            current={selectedDate}
            onDayPress={handleDayPress}
            markedDates={markedDates}
            theme={{
              calendarBackground: COLORS.card,
              textSectionTitleColor: COLORS.textSecondary,
              selectedDayBackgroundColor: COLORS.primary,
              selectedDayTextColor: COLORS.text,
              todayTextColor: COLORS.accent,
              dayTextColor: COLORS.text,
              textDisabledColor: COLORS.textMuted,
              monthTextColor: COLORS.text,
              arrowColor: COLORS.primary,
              textDayFontWeight: '500',
              textMonthFontWeight: '600',
              textDayHeaderFontWeight: '600',
            }}
            style={styles.calendar}
          />
        </View>

        {/* Selected Day Info */}
        {(selectedDayTransactions.length > 0 || selectedDaySubscriptions.length > 0) && (
          <View style={styles.dayInfo}>
            <Text style={styles.dayInfoTitle}>
              {format(parseISO(selectedDate), 'd MMMM yyyy', { locale: it })}
            </Text>
            {selectedDaySubscriptions.map((sub) => (
              <View key={sub.id} style={styles.dayItem}>
                <Feather name={sub.icon as any || 'credit-card'} size={16} color={sub.color || COLORS.accent} />
                <Text style={styles.dayItemText}>{sub.name}</Text>
                <Text style={[styles.dayItemAmount, { color: sub.color || COLORS.accent }]}>
                  -{formatCurrency(sub.amount)}
                </Text>
              </View>
            ))}
            {selectedDayTransactions.map((tx) => (
              <View key={tx.id} style={styles.dayItem}>
                <Feather name="shopping-bag" size={16} color={COLORS.warning} />
                <Text style={styles.dayItemText}>{tx.description}</Text>
                <Text style={[styles.dayItemAmount, { color: COLORS.warning }]}>-{formatCurrency(tx.amount)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Subscriptions Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Abbonamenti</Text>
            <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
              <Feather name="plus" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {subscriptions.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="calendar" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>Nessun abbonamento</Text>
              <Text style={styles.emptySubtext}>Aggiungi i tuoi abbonamenti mensili</Text>
            </View>
          ) : (
            subscriptions.map((sub) => (
              <TouchableOpacity
                key={sub.id}
                style={styles.subscriptionCard}
                onPress={() => openEditModal(sub)}
                onLongPress={() => handleDelete(sub.id)}
              >
                <View style={[styles.subscriptionIcon, { backgroundColor: (sub.color || COLORS.primary) + '20' }]}>
                  <Feather name={sub.icon as any || 'credit-card'} size={20} color={sub.color || COLORS.primary} />
                </View>
                <View style={styles.subscriptionInfo}>
                  <Text style={styles.subscriptionName}>{sub.name}</Text>
                  <Text style={styles.subscriptionDate}>Ogni {sub.day_of_month} del mese</Text>
                </View>
                <Text style={[styles.subscriptionAmount, { color: sub.color || COLORS.primary }]}>
                  {formatCurrency(sub.amount)}
                </Text>
              </TouchableOpacity>
            ))
          )}

          {subscriptions.length > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Totale Mensile</Text>
              <Text style={styles.totalAmount}>
                {formatCurrency(subscriptions.reduce((sum, sub) => sum + sub.amount, 0))}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingSubscription ? 'Modifica Abbonamento' : 'Nuovo Abbonamento'}
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Feather name="x" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Nome abbonamento"
              placeholderTextColor={COLORS.textMuted}
              value={formData.name}
              onChangeText={(text) => setFormData((p) => ({ ...p, name: text }))}
            />

            <TextInput
              style={styles.input}
              placeholder="Importo mensile"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              value={formData.amount}
              onChangeText={(text) => setFormData((p) => ({ ...p, amount: text }))}
            />

            <TextInput
              style={styles.input}
              placeholder="Giorno del mese (1-31)"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="number-pad"
              value={formData.day_of_month}
              onChangeText={(text) => setFormData((p) => ({ ...p, day_of_month: text }))}
            />

            <Text style={styles.inputLabel}>Icona</Text>
            <View style={styles.iconPicker}>
              {SUBSCRIPTION_ICONS.map((icon) => (
                <TouchableOpacity
                  key={icon.name}
                  style={[
                    styles.iconOption,
                    formData.icon === icon.name && { backgroundColor: COLORS.primary + '30' },
                  ]}
                  onPress={() => setFormData((p) => ({ ...p, icon: icon.name }))}
                >
                  <Feather
                    name={icon.name as any}
                    size={20}
                    color={formData.icon === icon.name ? COLORS.primary : COLORS.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Colore</Text>
            <View style={styles.colorPicker}>
              {COLORS.walletColors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    formData.color === color && styles.colorOptionSelected,
                  ]}
                  onPress={() => setFormData((p) => ({ ...p, color }))}
                />
              ))}
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleSave}>
              <Text style={styles.submitButtonText}>{editingSubscription ? 'Salva Modifiche' : 'Aggiungi'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  header: {
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  calendarContainer: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
    ...SHADOWS.medium,
  },
  calendar: {
    borderRadius: BORDER_RADIUS.lg,
  },
  dayInfo: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  dayInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textTransform: 'capitalize',
  },
  dayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    gap: SPACING.sm,
  },
  dayItemText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  dayItemAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  subscriptionCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  subscriptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscriptionInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  subscriptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  subscriptionDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  subscriptionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: SPACING.sm,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.accent,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
  },
  input: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  iconPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundLight,
  },
  colorPicker: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: COLORS.text,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
});
