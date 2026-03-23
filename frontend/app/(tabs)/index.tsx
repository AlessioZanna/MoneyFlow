import React, { useState, useCallback } from 'react';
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
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const WALLET_ICONS: Record<string, string> = {
  car: 'truck',
  'shopping-bag': 'shopping-bag',
  film: 'film',
  'more-horizontal': 'more-horizontal',
  wallet: 'credit-card',
  home: 'home',
  food: 'coffee',
  health: 'heart',
};

export default function HomeScreen() {
  const { budget, wallets, fetchWallets, fetchBudget, addWallet, deleteWallet, spendFromWallet, isLoading, initializeData } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSpendModal, setShowSpendModal] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
  const [newWallet, setNewWallet] = useState({ name: '', budget: '', icon: 'wallet', color: COLORS.walletColors[0] });
  const [spendData, setSpendData] = useState({ amount: '', description: '' });
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await initializeData();
    setRefreshing(false);
  }, []);

  const handleAddWallet = async () => {
    if (!newWallet.name || !newWallet.budget) {
      Alert.alert('Errore', 'Inserisci nome e budget');
      return;
    }
    await addWallet({
      name: newWallet.name,
      budget: parseFloat(newWallet.budget),
      spent: 0,
      icon: newWallet.icon,
      color: newWallet.color,
    });
    setNewWallet({ name: '', budget: '', icon: 'wallet', color: COLORS.walletColors[0] });
    setShowAddModal(false);
  };

  const handleDeleteWallet = (id: string) => {
    Alert.alert('Elimina Portafoglio', 'Sei sicuro di voler eliminare questo portafoglio?', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: () => deleteWallet(id) },
    ]);
  };

  const handleSpend = async () => {
    if (!selectedWallet || !spendData.amount || !spendData.description) {
      Alert.alert('Errore', 'Inserisci tutti i campi');
      return;
    }
    await spendFromWallet(
      selectedWallet,
      parseFloat(spendData.amount),
      spendData.description,
      format(new Date(), 'yyyy-MM-dd')
    );
    setSpendData({ amount: '', description: '' });
    setSelectedWallet(null);
    setShowSpendModal(false);
  };

  const openSpendModal = (walletId: string) => {
    setSelectedWallet(walletId);
    setShowSpendModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  const getWalletProgress = (spent: number, budget: number) => {
    return Math.min((spent / budget) * 100, 100);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>I Miei Soldi</Text>
          <Text style={styles.headerSubtitle}>{format(new Date(), 'MMMM yyyy', { locale: it })}</Text>
        </View>

        {/* Credit Card Balance */}
        <LinearGradient
          colors={['#6366F1', '#8B5CF6', '#A855F7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.creditCard}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>Saldo Disponibile</Text>
            <Feather name="wifi" size={24} color="rgba(255,255,255,0.7)" />
          </View>
          <Text style={styles.cardBalance}>{formatCurrency(budget?.remaining_balance || 0)}</Text>
          <View style={styles.cardFooter}>
            <View style={styles.cardChip} />
            <Text style={styles.cardNumber}>**** **** **** 4289</Text>
          </View>
        </LinearGradient>

        {/* Wallets Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Portafogli</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
              <Feather name="plus" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {wallets.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="inbox" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>Nessun portafoglio</Text>
              <Text style={styles.emptySubtext}>Aggiungi un portafoglio per iniziare</Text>
            </View>
          ) : (
            wallets.map((wallet) => (
              <TouchableOpacity
                key={wallet.id}
                style={[styles.walletCard, { borderLeftColor: wallet.color }]}
                onPress={() => openSpendModal(wallet.id)}
                onLongPress={() => handleDeleteWallet(wallet.id)}
              >
                <View style={styles.walletHeader}>
                  <View style={[styles.walletIcon, { backgroundColor: wallet.color + '20' }]}>
                    <Feather
                      name={(WALLET_ICONS[wallet.icon] || 'credit-card') as any}
                      size={20}
                      color={wallet.color}
                    />
                  </View>
                  <View style={styles.walletInfo}>
                    <Text style={styles.walletName}>{wallet.name}</Text>
                    <Text style={styles.walletBudget}>
                      {formatCurrency(wallet.spent)} / {formatCurrency(wallet.budget)}
                    </Text>
                  </View>
                  <View style={styles.walletRemaining}>
                    <Text style={[styles.walletRemainingAmount, { color: wallet.color }]}>
                      {formatCurrency(wallet.budget - wallet.spent)}
                    </Text>
                    <Text style={styles.walletRemainingLabel}>rimasti</Text>
                  </View>
                </View>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBackground}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${getWalletProgress(wallet.spent, wallet.budget)}%`,
                          backgroundColor: wallet.color,
                        },
                      ]}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add Wallet Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nuovo Portafoglio</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Feather name="x" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Nome portafoglio"
              placeholderTextColor={COLORS.textMuted}
              value={newWallet.name}
              onChangeText={(text) => setNewWallet((p) => ({ ...p, name: text }))}
            />

            <TextInput
              style={styles.input}
              placeholder="Budget mensile"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              value={newWallet.budget}
              onChangeText={(text) => setNewWallet((p) => ({ ...p, budget: text }))}
            />

            <Text style={styles.inputLabel}>Colore</Text>
            <View style={styles.colorPicker}>
              {COLORS.walletColors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    newWallet.color === color && styles.colorOptionSelected,
                  ]}
                  onPress={() => setNewWallet((p) => ({ ...p, color }))}
                />
              ))}
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleAddWallet}>
              <Text style={styles.submitButtonText}>Aggiungi Portafoglio</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Spend Modal */}
      <Modal visible={showSpendModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nuova Spesa</Text>
              <TouchableOpacity onPress={() => setShowSpendModal(false)}>
                <Feather name="x" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Importo"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              value={spendData.amount}
              onChangeText={(text) => setSpendData((p) => ({ ...p, amount: text }))}
            />

            <TextInput
              style={styles.input}
              placeholder="Descrizione"
              placeholderTextColor={COLORS.textMuted}
              value={spendData.description}
              onChangeText={(text) => setSpendData((p) => ({ ...p, description: text }))}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleSpend}>
              <Text style={styles.submitButtonText}>Registra Spesa</Text>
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
    textTransform: 'capitalize',
  },
  creditCard: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
    ...SHADOWS.large,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  cardLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  cardBalance: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: SPACING.lg,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  cardChip: {
    width: 40,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 6,
  },
  cardNumber: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 2,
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
  walletCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 4,
    ...SHADOWS.small,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  walletBudget: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  walletRemaining: {
    alignItems: 'flex-end',
  },
  walletRemainingAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  walletRemainingLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  progressContainer: {
    marginTop: SPACING.md,
  },
  progressBackground: {
    height: 6,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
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
