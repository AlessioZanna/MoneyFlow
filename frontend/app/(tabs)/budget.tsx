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
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../../src/store/useStore';
import { COLORS, SHADOWS, SPACING, BORDER_RADIUS } from '../../src/utils/theme';
import { Expense } from '../../src/types';

export default function BudgetScreen() {
  const {
    budget,
    expenses,
    subscriptions,
    updateBudget,
    transferToBudget,
    addExpense,
    updateExpense,
    deleteExpense,
    initializeData,
  } = useStore();
  const [salaryInput, setSalaryInput] = useState(String(budget?.monthly_salary || ''));
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formData, setFormData] = useState({ name: '', amount: '', is_fixed: true });
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await initializeData();
    setRefreshing(false);
  }, []);

  // Calculate totals
  const totals = useMemo(() => {
    const fixedExpenses = expenses.filter((e) => e.is_fixed).reduce((sum, e) => sum + e.amount, 0);
    const variableExpenses = expenses.filter((e) => !e.is_fixed).reduce((sum, e) => sum + e.amount, 0);
    const subscriptionsTotal = subscriptions.reduce((sum, s) => sum + s.amount, 0);
    const totalExpenses = fixedExpenses + variableExpenses + subscriptionsTotal;
    const salary = budget?.monthly_salary || 0;
    const remaining = salary - totalExpenses;

    return {
      fixedExpenses,
      variableExpenses,
      subscriptionsTotal,
      totalExpenses,
      salary,
      remaining,
    };
  }, [expenses, subscriptions, budget]);

  const handleSaveSalary = async () => {
    const salary = parseFloat(salaryInput) || 0;
    await updateBudget({ salary });
    Alert.alert('Salvato', 'Stipendio aggiornato');
  };

  const handleTransfer = async () => {
    if (totals.remaining <= 0) {
      Alert.alert('Errore', 'Non hai saldo disponibile da trasferire');
      return;
    }

    Alert.alert(
      'Conferma Trasferimento',
      `Vuoi trasferire ${formatCurrency(totals.remaining)} al saldo principale?`,
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Trasferisci',
          onPress: async () => {
            await transferToBudget(totals.remaining);
            Alert.alert('Successo', 'Saldo trasferito!');
          },
        },
      ]
    );
  };

  const openAddModal = (isFixed: boolean) => {
    setEditingExpense(null);
    setFormData({ name: '', amount: '', is_fixed: isFixed });
    setShowAddModal(true);
  };

  const openEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      name: expense.name,
      amount: String(expense.amount),
      is_fixed: expense.is_fixed,
    });
    setShowAddModal(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.amount) {
      Alert.alert('Errore', 'Compila tutti i campi');
      return;
    }

    const data = {
      name: formData.name,
      amount: parseFloat(formData.amount),
      is_fixed: formData.is_fixed,
      category: 'expense',
    };

    if (editingExpense) {
      await updateExpense(editingExpense.id, data);
    } else {
      await addExpense(data);
    }

    setShowAddModal(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Elimina Spesa', 'Sei sicuro di voler eliminare questa spesa?', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: () => deleteExpense(id) },
    ]);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  const fixedExpensesList = expenses.filter((e) => e.is_fixed);
  const variableExpensesList = expenses.filter((e) => !e.is_fixed);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Budget</Text>
          <Text style={styles.headerSubtitle}>Calcola il tuo budget mensile</Text>
        </View>

        {/* Salary Input */}
        <View style={styles.salarySection}>
          <Text style={styles.salaryLabel}>Stipendio Mensile</Text>
          <View style={styles.salaryInputContainer}>
            <Text style={styles.currencySymbol}>€</Text>
            <TextInput
              style={styles.salaryInput}
              value={salaryInput}
              onChangeText={setSalaryInput}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
            />
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveSalary}>
              <Feather name="check" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary Card */}
        <LinearGradient
          colors={totals.remaining >= 0 ? ['#10B981', '#059669'] : ['#EF4444', '#DC2626']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.summaryCard}
        >
          <Text style={styles.summaryLabel}>Residuo Disponibile</Text>
          <Text style={styles.summaryAmount}>{formatCurrency(totals.remaining)}</Text>
          <View style={styles.summaryBreakdown}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>Entrate</Text>
              <Text style={styles.summaryItemValue}>{formatCurrency(totals.salary)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>Uscite</Text>
              <Text style={styles.summaryItemValue}>-{formatCurrency(totals.totalExpenses)}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Transfer Button */}
        <TouchableOpacity
          style={[styles.transferButton, totals.remaining <= 0 && styles.transferButtonDisabled]}
          onPress={handleTransfer}
          disabled={totals.remaining <= 0}
        >
          <Feather name="arrow-up-circle" size={24} color={COLORS.text} />
          <Text style={styles.transferButtonText}>Trasferisci al Saldo Principale</Text>
        </TouchableOpacity>

        {/* Subscriptions Summary */}
        {subscriptions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Abbonamenti</Text>
              <Text style={styles.sectionTotal}>{formatCurrency(totals.subscriptionsTotal)}</Text>
            </View>
            <View style={styles.infoCard}>
              <Feather name="info" size={16} color={COLORS.textSecondary} />
              <Text style={styles.infoText}>
                Hai {subscriptions.length} abbonamenti attivi. Gestiscili nella sezione Calendario.
              </Text>
            </View>
          </View>
        )}

        {/* Fixed Expenses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Spese Fisse</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => openAddModal(true)}>
              <Feather name="plus" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {fixedExpensesList.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Nessuna spesa fissa</Text>
            </View>
          ) : (
            fixedExpensesList.map((expense) => (
              <TouchableOpacity
                key={expense.id}
                style={styles.expenseCard}
                onPress={() => openEditModal(expense)}
                onLongPress={() => handleDelete(expense.id)}
              >
                <View style={styles.expenseIcon}>
                  <Feather name="repeat" size={18} color={COLORS.warning} />
                </View>
                <Text style={styles.expenseName}>{expense.name}</Text>
                <Text style={styles.expenseAmount}>{formatCurrency(expense.amount)}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Variable Expenses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Spese Variabili</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => openAddModal(false)}>
              <Feather name="plus" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {variableExpensesList.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Nessuna spesa variabile</Text>
            </View>
          ) : (
            variableExpensesList.map((expense) => (
              <TouchableOpacity
                key={expense.id}
                style={styles.expenseCard}
                onPress={() => openEditModal(expense)}
                onLongPress={() => handleDelete(expense.id)}
              >
                <View style={[styles.expenseIcon, { backgroundColor: COLORS.accent + '20' }]}>
                  <Feather name="trending-up" size={18} color={COLORS.accent} />
                </View>
                <Text style={styles.expenseName}>{expense.name}</Text>
                <Text style={styles.expenseAmount}>{formatCurrency(expense.amount)}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Breakdown */}
        <View style={styles.breakdownSection}>
          <Text style={styles.breakdownTitle}>Riepilogo</Text>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Abbonamenti</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(totals.subscriptionsTotal)}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Spese Fisse</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(totals.fixedExpenses)}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Spese Variabili</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(totals.variableExpenses)}</Text>
          </View>
          <View style={[styles.breakdownRow, styles.breakdownTotal]}>
            <Text style={styles.breakdownTotalLabel}>Totale Uscite</Text>
            <Text style={styles.breakdownTotalValue}>{formatCurrency(totals.totalExpenses)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingExpense ? 'Modifica Spesa' : formData.is_fixed ? 'Nuova Spesa Fissa' : 'Nuova Spesa Variabile'}
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Feather name="x" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Nome spesa"
              placeholderTextColor={COLORS.textMuted}
              value={formData.name}
              onChangeText={(text) => setFormData((p) => ({ ...p, name: text }))}
            />

            <TextInput
              style={styles.input}
              placeholder="Importo"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              value={formData.amount}
              onChangeText={(text) => setFormData((p) => ({ ...p, amount: text }))}
            />

            <View style={styles.typeToggle}>
              <TouchableOpacity
                style={[styles.typeOption, formData.is_fixed && styles.typeOptionActive]}
                onPress={() => setFormData((p) => ({ ...p, is_fixed: true }))}
              >
                <Feather name="repeat" size={18} color={formData.is_fixed ? COLORS.text : COLORS.textMuted} />
                <Text style={[styles.typeOptionText, formData.is_fixed && styles.typeOptionTextActive]}>Fissa</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeOption, !formData.is_fixed && styles.typeOptionActive]}
                onPress={() => setFormData((p) => ({ ...p, is_fixed: false }))}
              >
                <Feather name="trending-up" size={18} color={!formData.is_fixed ? COLORS.text : COLORS.textMuted} />
                <Text style={[styles.typeOptionText, !formData.is_fixed && styles.typeOptionTextActive]}>
                  Variabile
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleSave}>
              <Text style={styles.submitButtonText}>{editingExpense ? 'Salva Modifiche' : 'Aggiungi'}</Text>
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
  salarySection: {
    marginBottom: SPACING.lg,
  },
  salaryLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  salaryInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.small,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginRight: SPACING.sm,
  },
  salaryInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  saveButton: {
    backgroundColor: COLORS.success,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.large,
  },
  summaryLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  summaryAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    marginVertical: SPACING.sm,
  },
  summaryBreakdown: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  summaryItem: {
    flex: 1,
  },
  summaryItemLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  summaryItemValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: SPACING.md,
  },
  transferButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
    ...SHADOWS.medium,
  },
  transferButtonDisabled: {
    backgroundColor: COLORS.card,
    opacity: 0.6,
  },
  transferButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  sectionTotal: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.accent,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  emptyState: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  expenseCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  expenseIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.warning + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
  expenseAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.error,
  },
  breakdownSection: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.xxl,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  breakdownLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  breakdownTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
  },
  breakdownTotalLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  breakdownTotalValue: {
    fontSize: 16,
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
  typeToggle: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: BORDER_RADIUS.md,
  },
  typeOptionActive: {
    backgroundColor: COLORS.primary,
  },
  typeOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  typeOptionTextActive: {
    color: COLORS.text,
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
