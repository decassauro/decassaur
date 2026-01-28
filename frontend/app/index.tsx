import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';

// Definição dos tipos
type Species = {
  id: string;
  name: string;
  scientificName: string;
  percentage: number;
  rangeMin: number;
  rangeMax: number;
};

type Condition = {
  id: string;
  name: string;
  multiplier: number;
};

type DietDistribution = {
  pellets: number;
  vegetables: number;
  fruits: number;
  seeds: number;
};

// Dados das espécies
const SPECIES: Species[] = [
  {
    id: 'budgie',
    name: 'Periquito',
    scientificName: 'Melopsittacus undulatus',
    percentage: 10,
    rangeMin: 8,
    rangeMax: 12,
  },
  {
    id: 'cockatiel',
    name: 'Calopsita',
    scientificName: 'Nymphicus hollandicus',
    percentage: 8,
    rangeMin: 7,
    rangeMax: 10,
  },
  {
    id: 'parrot',
    name: 'Papagaio',
    scientificName: 'Amazona sp.',
    percentage: 6,
    rangeMin: 5,
    rangeMax: 8,
  },
  {
    id: 'macaw',
    name: 'Arara',
    scientificName: 'Ara sp.',
    percentage: 5,
    rangeMin: 4,
    rangeMax: 6,
  },
  {
    id: 'jandaia',
    name: 'Jandaia-coquinho',
    scientificName: 'Eupsittula aurea',
    percentage: 7,
    rangeMin: 6,
    rangeMax: 8,
  },
  {
    id: 'maritaca',
    name: 'Maritaca',
    scientificName: 'Psittacara leucophthalmus',
    percentage: 6,
    rangeMin: 5,
    rangeMax: 7,
  },
  {
    id: 'brotogeris',
    name: 'Periquito-de-encontro-amarelo',
    scientificName: 'Brotogeris chiriri',
    percentage: 9,
    rangeMin: 8,
    rangeMax: 10,
  },
];

// Condições do animal
const CONDITIONS: Condition[] = [
  { id: 'maintenance', name: 'Manutenção', multiplier: 1.0 },
  { id: 'high_activity', name: 'Atividade Alta', multiplier: 1.2 },
  { id: 'reproduction', name: 'Reprodução', multiplier: 1.2 },
  { id: 'growth', name: 'Crescimento', multiplier: 1.15 },
  { id: 'obese', name: 'Obeso', multiplier: 0.85 },
];

// Distribuição padrão da dieta
const DEFAULT_DIET: DietDistribution = {
  pellets: 60,
  vegetables: 25,
  fruits: 10,
  seeds: 5,
};

export default function Index() {
  const [selectedSpecies, setSelectedSpecies] = useState<string>('');
  const [weight, setWeight] = useState<string>('');
  const [selectedCondition, setSelectedCondition] = useState<string>('maintenance');
  const [calculated, setCalculated] = useState<boolean>(false);
  const [showAdjustments, setShowAdjustments] = useState<boolean>(false);
  
  // Percentuais da dieta (ajustáveis)
  const [dietDistribution, setDietDistribution] = useState<DietDistribution>(DEFAULT_DIET);
  
  // Resultados do cálculo
  const [results, setResults] = useState<{
    totalDaily: number;
    pellets: number;
    vegetables: number;
    fruits: number;
    seeds: number;
    percentageUsed: number;
  } | null>(null);

  const handleCalculate = () => {
    if (!selectedSpecies || !weight || parseFloat(weight) <= 0) {
      alert('Por favor, preencha todos os campos corretamente');
      return;
    }

    const species = SPECIES.find(s => s.id === selectedSpecies);
    const condition = CONDITIONS.find(c => c.id === selectedCondition);
    
    if (!species || !condition) return;

    const weightNum = parseFloat(weight);
    const baseConsumption = weightNum * (species.percentage / 100);
    const totalDaily = baseConsumption * condition.multiplier;

    const calculatedResults = {
      totalDaily: parseFloat(totalDaily.toFixed(2)),
      pellets: parseFloat((totalDaily * dietDistribution.pellets / 100).toFixed(2)),
      vegetables: parseFloat((totalDaily * dietDistribution.vegetables / 100).toFixed(2)),
      fruits: parseFloat((totalDaily * dietDistribution.fruits / 100).toFixed(2)),
      seeds: parseFloat((totalDaily * dietDistribution.seeds / 100).toFixed(2)),
      percentageUsed: species.percentage * condition.multiplier,
    };

    setResults(calculatedResults);
    setCalculated(true);
  };

  const handleSliderChange = (key: keyof DietDistribution, value: number) => {
    const newDiet = { ...dietDistribution, [key]: Math.round(value) };
    setDietDistribution(newDiet);
    
    // Recalcular se já tiver calculado
    if (calculated && results) {
      const totalDaily = results.totalDaily;
      setResults({
        ...results,
        pellets: parseFloat((totalDaily * newDiet.pellets / 100).toFixed(2)),
        vegetables: parseFloat((totalDaily * newDiet.vegetables / 100).toFixed(2)),
        fruits: parseFloat((totalDaily * newDiet.fruits / 100).toFixed(2)),
        seeds: parseFloat((totalDaily * newDiet.seeds / 100).toFixed(2)),
      });
    }
  };

  const totalPercentage = Object.values(dietDistribution).reduce((a, b) => a + b, 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Ionicons name="paw" size={40} color="#FFFFFF" />
            <Text style={styles.headerTitle}>Calculadora Veterinária</Text>
            <Text style={styles.headerSubtitle}>Tratos Alimentares - Psitacídeos</Text>
          </View>

          {/* Formulário */}
          <View style={styles.formContainer}>
            {/* Espécie */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Espécie / Grupo Animal</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedSpecies}
                  onValueChange={(value) => setSelectedSpecies(value)}
                  style={styles.picker}
                >
                  <Picker.Item label="Selecione uma espécie" value="" />
                  {SPECIES.map((species) => (
                    <Picker.Item
                      key={species.id}
                      label={`${species.name} (${species.scientificName})`}
                      value={species.id}
                    />
                  ))}
                </Picker>
              </View>
            </View>

            {/* Peso */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Peso do Animal (gramas)</Text>
              <TextInput
                style={styles.input}
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
                placeholder="Ex: 400"
                placeholderTextColor="#999"
              />
            </View>

            {/* Condição */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Condição do Animal</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedCondition}
                  onValueChange={(value) => setSelectedCondition(value)}
                  style={styles.picker}
                >
                  {CONDITIONS.map((condition) => (
                    <Picker.Item
                      key={condition.id}
                      label={condition.name}
                      value={condition.id}
                    />
                  ))}
                </Picker>
              </View>
            </View>

            {/* Botão Calcular */}
            <TouchableOpacity style={styles.calculateButton} onPress={handleCalculate}>
              <Ionicons name="calculator" size={24} color="#FFFFFF" />
              <Text style={styles.calculateButtonText}>Calcular Trato</Text>
            </TouchableOpacity>
          </View>

          {/* Resultados */}
          {calculated && results && (
            <View style={styles.resultsContainer}>
              <Text style={styles.resultsTitle}>Resultados do Cálculo</Text>
              
              {/* Consumo Total */}
              <View style={[styles.resultCard, styles.totalCard]}>
                <Ionicons name="nutrition" size={32} color="#2D5016" />
                <View style={styles.resultContent}>
                  <Text style={styles.resultLabel}>Consumo Total Diário</Text>
                  <Text style={styles.resultValue}>{results.totalDaily} g</Text>
                  <Text style={styles.resultPercentage}>
                    ({results.percentageUsed.toFixed(1)}% do peso corporal)
                  </Text>
                </View>
              </View>

              {/* Distribuição */}
              <Text style={styles.distributionTitle}>Distribuição da Dieta</Text>
              
              <View style={styles.resultCard}>
                <Ionicons name="fast-food" size={24} color="#4A7C2F" />
                <View style={styles.resultContent}>
                  <Text style={styles.resultLabel}>Ração Extrusada ({dietDistribution.pellets}%)</Text>
                  <Text style={styles.resultValue}>{results.pellets} g</Text>
                </View>
              </View>

              <View style={styles.resultCard}>
                <Ionicons name="leaf" size={24} color="#4A7C2F" />
                <View style={styles.resultContent}>
                  <Text style={styles.resultLabel}>Vegetais ({dietDistribution.vegetables}%)</Text>
                  <Text style={styles.resultValue}>{results.vegetables} g</Text>
                </View>
              </View>

              <View style={styles.resultCard}>
                <Ionicons name="nutrition-outline" size={24} color="#4A7C2F" />
                <View style={styles.resultContent}>
                  <Text style={styles.resultLabel}>Frutas ({dietDistribution.fruits}%)</Text>
                  <Text style={styles.resultValue}>{results.fruits} g</Text>
                </View>
              </View>

              <View style={styles.resultCard}>
                <Ionicons name="ellipse" size={24} color="#4A7C2F" />
                <View style={styles.resultContent}>
                  <Text style={styles.resultLabel}>Sementes/Oleaginosas ({dietDistribution.seeds}%)</Text>
                  <Text style={styles.resultValue}>{results.seeds} g</Text>
                </View>
              </View>
            </View>
          )}

          {/* Ajuste Manual */}
          <View style={styles.adjustmentContainer}>
            <TouchableOpacity
              style={styles.adjustmentHeader}
              onPress={() => setShowAdjustments(!showAdjustments)}
            >
              <Text style={styles.adjustmentTitle}>Ajustar Percentuais Manualmente</Text>
              <Ionicons
                name={showAdjustments ? 'chevron-up' : 'chevron-down'}
                size={24}
                color="#2D5016"
              />
            </TouchableOpacity>

            {showAdjustments && (
              <View style={styles.adjustmentContent}>
                <View style={styles.sliderGroup}>
                  <View style={styles.sliderHeader}>
                    <Text style={styles.sliderLabel}>Ração Extrusada</Text>
                    <Text style={styles.sliderValue}>{dietDistribution.pellets}%</Text>
                  </View>
                  <Slider
                    value={dietDistribution.pellets}
                    onValueChange={(value) => handleSliderChange('pellets', value)}
                    minimumValue={0}
                    maximumValue={100}
                    step={5}
                    minimumTrackTintColor="#4A7C2F"
                    maximumTrackTintColor="#DDD"
                    thumbTintColor="#2D5016"
                  />
                </View>

                <View style={styles.sliderGroup}>
                  <View style={styles.sliderHeader}>
                    <Text style={styles.sliderLabel}>Vegetais</Text>
                    <Text style={styles.sliderValue}>{dietDistribution.vegetables}%</Text>
                  </View>
                  <Slider
                    value={dietDistribution.vegetables}
                    onValueChange={(value) => handleSliderChange('vegetables', value)}
                    minimumValue={0}
                    maximumValue={100}
                    step={5}
                    minimumTrackTintColor="#4A7C2F"
                    maximumTrackTintColor="#DDD"
                    thumbTintColor="#2D5016"
                  />
                </View>

                <View style={styles.sliderGroup}>
                  <View style={styles.sliderHeader}>
                    <Text style={styles.sliderLabel}>Frutas</Text>
                    <Text style={styles.sliderValue}>{dietDistribution.fruits}%</Text>
                  </View>
                  <Slider
                    value={dietDistribution.fruits}
                    onValueChange={(value) => handleSliderChange('fruits', value)}
                    minimumValue={0}
                    maximumValue={100}
                    step={5}
                    minimumTrackTintColor="#4A7C2F"
                    maximumTrackTintColor="#DDD"
                    thumbTintColor="#2D5016"
                  />
                </View>

                <View style={styles.sliderGroup}>
                  <View style={styles.sliderHeader}>
                    <Text style={styles.sliderLabel}>Sementes</Text>
                    <Text style={styles.sliderValue}>{dietDistribution.seeds}%</Text>
                  </View>
                  <Slider
                    value={dietDistribution.seeds}
                    onValueChange={(value) => handleSliderChange('seeds', value)}
                    minimumValue={0}
                    maximumValue={100}
                    step={5}
                    minimumTrackTintColor="#4A7C2F"
                    maximumTrackTintColor="#DDD"
                    thumbTintColor="#2D5016"
                  />
                </View>

                <View style={[styles.totalPercentageCard, totalPercentage !== 100 && styles.totalPercentageError]}>
                  <Text style={styles.totalPercentageLabel}>Total:</Text>
                  <Text style={styles.totalPercentageValue}>{totalPercentage}%</Text>
                </View>
                {totalPercentage !== 100 && (
                  <Text style={styles.warningText}>⚠️ O total deve somar 100%</Text>
                )}
              </View>
            )}
          </View>

          {/* Avisos Nutricionais */}
          <View style={styles.warningContainer}>
            <View style={styles.warningHeader}>
              <Ionicons name="information-circle" size={24} color="#6B4423" />
              <Text style={styles.warningTitle}>Avisos Nutricionais</Text>
            </View>
            <Text style={styles.warningItem}>• Estes valores são referências médias baseadas em literatura veterinária</Text>
            <Text style={styles.warningItem}>• Ajustes individuais devem ser feitos por médico-veterinário</Text>
            <Text style={styles.warningItem}>• Evite dietas ricas em sementes - podem causar obesidade e deficiências nutricionais</Text>
            <Text style={styles.warningItem}>• Varie os tipos de vegetais e frutas oferecidos</Text>
            <Text style={styles.warningItem}>• Água fresca deve estar sempre disponível</Text>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Desenvolvido para uso em zoológicos, criadouros e clínicas veterinárias</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#2D5016',
  },
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    backgroundColor: '#2D5016',
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 12,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E0E0E0',
    marginTop: 4,
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    elevation: 3,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D5016',
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#7FA650',
    borderRadius: 12,
    backgroundColor: '#F9F9F9',
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  input: {
    borderWidth: 1,
    borderColor: '#7FA650',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
    color: '#2C2C2C',
  },
  calculateButton: {
    backgroundColor: '#4A7C2F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
    elevation: 4,
  },
  calculateButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  resultsContainer: {
    margin: 16,
    marginTop: 8,
  },
  resultsTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2D5016',
    marginBottom: 16,
  },
  totalCard: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4A7C2F',
    borderWidth: 2,
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
  },
  resultContent: {
    marginLeft: 16,
    flex: 1,
  },
  resultLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2D5016',
  },
  resultPercentage: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  distributionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B4423',
    marginTop: 16,
    marginBottom: 12,
  },
  adjustmentContainer: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginTop: 8,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
  },
  adjustmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F5F5F0',
  },
  adjustmentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D5016',
  },
  adjustmentContent: {
    padding: 16,
  },
  sliderGroup: {
    marginBottom: 20,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sliderLabel: {
    fontSize: 14,
    color: '#2C2C2C',
    fontWeight: '500',
  },
  sliderValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4A7C2F',
  },
  totalPercentageCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    marginTop: 8,
  },
  totalPercentageError: {
    backgroundColor: '#FFE0E0',
  },
  totalPercentageLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C2C2C',
  },
  totalPercentageValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2D5016',
  },
  warningText: {
    fontSize: 14,
    color: '#D32F2F',
    marginTop: 8,
    textAlign: 'center',
  },
  warningContainer: {
    backgroundColor: '#FFF8E1',
    margin: 16,
    marginTop: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A67C52',
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B4423',
    marginLeft: 8,
  },
  warningItem: {
    fontSize: 14,
    color: '#5D4037',
    lineHeight: 20,
    marginBottom: 6,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});