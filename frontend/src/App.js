import React, { useState, useEffect } from 'react';
import '@/App.css';
import axios from 'axios';
import { Calculator, Scale, Activity, Utensils, TrendingUp, TrendingDown, Minus, AlertCircle, CheckCircle2, PawPrint, ChevronRight, ChevronLeft, Plus, X, Info } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CHART_COLORS = ['#d97706', '#92400e', '#78350f', '#451a03', '#fbbf24'];

function App() {
  const [step, setStep] = useState('species');
  const [species, setSpecies] = useState(null);
  const [weight, setWeight] = useState('');
  const [lifeStage, setLifeStage] = useState('adult');
  const [activityLevel, setActivityLevel] = useState('moderate');
  const [availableFoods, setAvailableFoods] = useState([]);
  const [selectedFoods, setSelectedFoods] = useState([]);
  const [results, setResults] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showAdjustment, setShowAdjustment] = useState(false);

  useEffect(() => {
    if (species) {
      loadFoods();
    }
  }, [species]);

  const loadFoods = async () => {
    try {
      const response = await axios.get(`${API}/foods`, {
        params: { species }
      });
      setAvailableFoods(response.data.foods);
    } catch (error) {
      console.error('Erro ao carregar alimentos:', error);
      toast.error('Erro ao carregar lista de alimentos');
    }
  };

  const handleSpeciesSelect = (selectedSpecies) => {
    setSpecies(selectedSpecies);
    setStep('data');
    setSelectedFoods([]);
    setResults(null);
  };

  const handleAddFood = (foodId) => {
    const food = availableFoods.find(f => f.id === foodId);
    if (!food) return;

    if (selectedFoods.find(f => f.food_id === foodId)) {
      toast.error('Este alimento já foi adicionado');
      return;
    }

    setSelectedFoods([...selectedFoods, {
      food_id: foodId,
      amount_grams: 100,
      food_name: food.name
    }]);
    toast.success('Alimento adicionado');
  };

  const handleRemoveFood = (foodId) => {
    setSelectedFoods(selectedFoods.filter(f => f.food_id !== foodId));
    toast.success('Alimento removido');
  };

  const handleAmountChange = (foodId, newAmount) => {
    setSelectedFoods(selectedFoods.map(f => 
      f.food_id === foodId ? { ...f, amount_grams: parseFloat(newAmount) || 0 } : f
    ));
  };

  const calculateIdealDiet = async () => {
    if (!weight || parseFloat(weight) <= 0) {
      toast.error('Por favor, insira um peso válido');
      return;
    }

    if (selectedFoods.length === 0) {
      toast.error('Por favor, adicione pelo menos um alimento');
      return;
    }

    setIsCalculating(true);
    try {
      // Primeiro, calcular o MER do animal
      const tempResponse = await axios.post(`${API}/calculate`, {
        species,
        weight_kg: parseFloat(weight),
        life_stage: lifeStage,
        activity_level: activityLevel,
        foods: selectedFoods.map(f => ({
          food_id: f.food_id,
          amount_grams: 100
        }))
      });

      const targetMER = tempResponse.data.mer;

      // Ajustar porções para atingir exatamente o MER
      const response = await axios.post(`${API}/adjust-portions`, {
        species,
        foods: selectedFoods.map(f => ({
          food_id: f.food_id,
          amount_grams: f.amount_grams
        })),
        target_kcal: targetMER
      });

      // Atualizar quantidades com as ajustadas
      const adjustedFoods = response.data.adjusted_foods.map(af => ({
        food_id: af.food_id,
        amount_grams: af.amount_grams,
        food_name: af.food_name
      }));

      setSelectedFoods(adjustedFoods);

      // Calcular novamente com as quantidades ajustadas
      const finalResponse = await axios.post(`${API}/calculate`, {
        species,
        weight_kg: parseFloat(weight),
        life_stage: lifeStage,
        activity_level: activityLevel,
        foods: adjustedFoods.map(f => ({
          food_id: f.food_id,
          amount_grams: f.amount_grams
        }))
      });
      
      setResults(finalResponse.data);
      setStep('results');
      toast.success('Dieta ideal calculada!');
    } catch (error) {
      console.error('Erro ao calcular:', error);
      toast.error(error.response?.data?.detail || 'Erro ao calcular nutrição');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleCalculate = async () => {
    if (!weight || parseFloat(weight) <= 0) {
      toast.error('Por favor, insira um peso válido');
      return;
    }

    if (selectedFoods.length === 0) {
      toast.error('Por favor, adicione pelo menos um alimento');
      return;
    }

    setIsCalculating(true);
    try {
      const response = await axios.post(`${API}/calculate`, {
        species,
        weight_kg: parseFloat(weight),
        life_stage: lifeStage,
        activity_level: activityLevel,
        foods: selectedFoods.map(f => ({
          food_id: f.food_id,
          amount_grams: f.amount_grams
        }))
      });
      
      setResults(response.data);
      setStep('results');
      toast.success('Cálculo realizado!');
    } catch (error) {
      console.error('Erro ao calcular:', error);
      toast.error(error.response?.data?.detail || 'Erro ao calcular nutrição');
    } finally {
      setIsCalculating(false);
    }
  };

  const handlePercentageChange = async (foodIndex, newPercentage) => {
    if (!results) return;

    const newPercentages = results.foods_breakdown.map((f, idx) => 
      idx === foodIndex ? newPercentage : f.percentage
    );
    
    const total = newPercentages.reduce((sum, p) => sum + p, 0);
    if (Math.abs(total - 100) > 0.1) {
      const diff = 100 - total;
      const otherIndices = newPercentages.map((_, idx) => idx).filter(idx => idx !== foodIndex);
      const perOther = diff / otherIndices.length;
      
      otherIndices.forEach(idx => {
        newPercentages[idx] = Math.max(0, newPercentages[idx] + perOther);
      });
    }

    try {
      const updatedFoods = selectedFoods.map((food, idx) => {
        const targetKcal = (newPercentages[idx] / 100) * results.mer;
        const foodData = availableFoods.find(f => f.id === food.food_id);
        let newAmount;
        
        if (foodData.kcal_per_100g) {
          newAmount = (targetKcal / foodData.kcal_per_100g) * 100;
        } else if (foodData.kcal_per_gram) {
          newAmount = targetKcal / foodData.kcal_per_gram;
        } else {
          newAmount = food.amount_grams;
        }
        
        return {
          ...food,
          amount_grams: newAmount
        };
      });

      setSelectedFoods(updatedFoods);
      
      const response = await axios.post(`${API}/calculate`, {
        species,
        weight_kg: parseFloat(weight),
        life_stage: lifeStage,
        activity_level: activityLevel,
        foods: updatedFoods.map(f => ({
          food_id: f.food_id,
          amount_grams: f.amount_grams
        }))
      });
      
      setResults(response.data);
    } catch (error) {
      console.error('Erro ao ajustar porções:', error);
      toast.error('Erro ao ajustar porções');
    }
  };

  const resetCalculator = () => {
    setStep('species');
    setSpecies(null);
    setWeight('');
    setLifeStage('adult');
    setActivityLevel('moderate');
    setSelectedFoods([]);
    setResults(null);
    setShowAdjustment(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-amber-50/30">
      {/* Mobile Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-stone-200 sticky top-0 z-50 shadow-sm">
        <div className="px-4 py-3 safe-area-top">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-amber-600 p-2 rounded-xl shadow-md">
                <PawPrint className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-stone-900" style={{fontFamily: 'Manrope, sans-serif'}}>WildNutri</h1>
                <p className="text-[10px] text-stone-500 uppercase tracking-wider font-semibold">Calc Veterinário</p>
              </div>
            </div>
            {step !== 'species' && (
              <Button
                onClick={resetCalculator}
                size="sm"
                variant="ghost"
                className="text-stone-600 hover:text-stone-900 text-sm"
                data-testid="reset-button"
              >
                Novo
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-20 safe-area-bottom">
        {step === 'species' && <SpeciesSelection onSelect={handleSpeciesSelect} />}
        
        {step === 'data' && (
          <DataInput
            species={species}
            weight={weight}
            setWeight={setWeight}
            lifeStage={lifeStage}
            setLifeStage={setLifeStage}
            activityLevel={activityLevel}
            setActivityLevel={setActivityLevel}
            availableFoods={availableFoods}
            selectedFoods={selectedFoods}
            onAddFood={handleAddFood}
            onRemoveFood={handleRemoveFood}
            onAmountChange={handleAmountChange}
            onCalculate={handleCalculate}
            onCalculateIdeal={calculateIdealDiet}
            isCalculating={isCalculating}
            onBack={() => setStep('species')}
          />
        )}
        
        {step === 'results' && results && (
          <ResultsDashboard
            species={species}
            weight={weight}
            lifeStage={lifeStage}
            activityLevel={activityLevel}
            results={results}
            onBack={() => setStep('data')}
            onPercentageChange={handlePercentageChange}
            showAdjustment={showAdjustment}
            setShowAdjustment={setShowAdjustment}
          />
        )}
      </main>
    </div>
  );
}

function SpeciesSelection({ onSelect }) {
  return (
    <div className="px-4 py-6 space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-stone-900" style={{fontFamily: 'Manrope, sans-serif'}}>
          Selecione a Espécie
        </h2>
        <p className="text-sm text-stone-600">Escolha para iniciar o cálculo nutricional</p>
      </div>

      <div className="space-y-4">
        <Card
          className="cursor-pointer group relative overflow-hidden rounded-2xl border-2 border-transparent active:scale-[0.98] transition-all shadow-lg"
          onClick={() => onSelect('canid')}
          data-testid="species-canid-card"
        >
          <div className="relative h-56 overflow-hidden">
            <img
              src="https://images.pexels.com/photos/682361/pexels-photo-682361.jpeg"
              alt="Canídeo Silvestre"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/95 via-stone-900/60 to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <h3 className="text-2xl font-bold text-white mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Canídeos</h3>
              <p className="text-stone-200 text-sm mb-3">Dieta mista: proteína animal + frutas</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center text-amber-400 font-semibold">
                  <span>Selecionar</span>
                  <ChevronRight className="w-5 h-5 ml-1" />
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card
          className="cursor-pointer group relative overflow-hidden rounded-2xl border-2 border-transparent active:scale-[0.98] transition-all shadow-lg"
          onClick={() => onSelect('felid')}
          data-testid="species-felid-card"
        >
          <div className="relative h-56 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1759427596880-e0d310dc865e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzOTB8MHwxfHNlYXJjaHwyfHx3aWxkJTIwamFndWFyJTIwcG9ydHJhaXQlMjBuYXR1cmV8ZW58MHx8fHwxNzY5NzA1ODQzfDA&ixlib=rb-4.1.0&q=85"
              alt="Felino Silvestre"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/95 via-stone-900/60 to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <h3 className="text-2xl font-bold text-white mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Felinos</h3>
              <p className="text-stone-200 text-sm mb-3">Carnívoros estritos: apenas proteína</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center text-amber-400 font-semibold">
                  <span>Selecionar</span>
                  <ChevronRight className="w-5 h-5 ml-1" />
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function DataInput({
  species,
  weight,
  setWeight,
  lifeStage,
  setLifeStage,
  activityLevel,
  setActivityLevel,
  availableFoods,
  selectedFoods,
  onAddFood,
  onRemoveFood,
  onAmountChange,
  onCalculate,
  onCalculateIdeal,
  isCalculating,
  onBack
}) {
  const speciesName = species === 'canid' ? 'Canídeo' : 'Felino';
  const proteins = availableFoods.filter(f => f.category === 'protein');
  const fruits = availableFoods.filter(f => f.category === 'fruit');
  const supplements = availableFoods.filter(f => f.category === 'supplement');
  const [showFoodSelector, setShowFoodSelector] = useState(false);

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Back button */}
      <Button
        onClick={onBack}
        variant="ghost"
        size="sm"
        className="text-stone-600 -ml-2"
      >
        <ChevronLeft className="w-4 h-4 mr-1" /> Voltar
      </Button>

      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-stone-900" style={{fontFamily: 'Manrope, sans-serif'}}>
          Dados do {speciesName}
        </h2>
        <p className="text-sm text-stone-600">Preencha as informações</p>
      </div>

      {/* Animal Data Card */}
      <Card className="bg-white border border-stone-200 rounded-2xl shadow-sm p-5">
        <h3 className="text-base font-semibold text-stone-800 mb-4 flex items-center gap-2">
          <Scale className="w-5 h-5 text-amber-600" />
          Informações do Animal
        </h3>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="weight" className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2 block">
              Peso (kg)
            </Label>
            <Input
              id="weight"
              type="number"
              step="0.1"
              min="0"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="Ex: 25.5"
              className="h-12 text-base bg-white border-2 border-stone-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl"
              data-testid="weight-input"
            />
          </div>

          <div>
            <Label htmlFor="life-stage" className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2 block">
              Fase de Vida
            </Label>
            <Select value={lifeStage} onValueChange={setLifeStage}>
              <SelectTrigger
                id="life-stage"
                className="h-12 text-base bg-white border-2 border-stone-200 focus:border-amber-500 rounded-xl"
                data-testid="life-stage-select"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="puppy">Filhote/Crescimento</SelectItem>
                <SelectItem value="adult">Adulto</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="activity" className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2 block">
              Nível de Atividade
            </Label>
            <Select value={activityLevel} onValueChange={setActivityLevel}>
              <SelectTrigger
                id="activity"
                className="h-12 text-base bg-white border-2 border-stone-200 focus:border-amber-500 rounded-xl"
                data-testid="activity-level-select"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Pouco Ativo</SelectItem>
                <SelectItem value="moderate">Moderado</SelectItem>
                <SelectItem value="active">Muito Ativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Selected Foods */}
      <Card className="bg-white border border-stone-200 rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-stone-800 flex items-center gap-2">
            <Utensils className="w-5 h-5 text-amber-600" />
            Alimentos ({selectedFoods.length})
          </h3>
          <Button
            onClick={() => setShowFoodSelector(true)}
            size="sm"
            className="bg-amber-600 hover:bg-amber-700 text-white h-9 px-4 rounded-lg shadow-sm"
          >
            <Plus className="w-4 h-4 mr-1" /> Adicionar
          </Button>
        </div>

        {selectedFoods.length === 0 ? (
          <div className="text-center py-8 text-stone-400">
            <Utensils className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nenhum alimento selecionado</p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedFoods.map(food => (
              <div key={food.food_id} className="p-4 bg-stone-50 rounded-xl border border-stone-200" data-testid={`selected-food-${food.food_id}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="font-medium text-stone-900 text-sm">{food.food_name}</div>
                  </div>
                  <Button
                    onClick={() => onRemoveFood(food.food_id)}
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 -mr-2 -mt-2"
                    data-testid={`remove-food-${food.food_id}`}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="1"
                    min="0"
                    value={food.amount_grams}
                    onChange={(e) => onAmountChange(food.food_id, e.target.value)}
                    className="text-center h-10 text-base font-semibold"
                    data-testid={`amount-input-${food.food_id}`}
                  />
                  <span className="text-sm text-stone-500 whitespace-nowrap">gramas</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Calculate Buttons */}
      <div className="space-y-3">
        <Button
          onClick={onCalculateIdeal}
          disabled={isCalculating || !weight || selectedFoods.length === 0}
          className="w-full bg-amber-600 text-white hover:bg-amber-700 h-14 text-base font-semibold rounded-2xl shadow-lg active:scale-[0.98] transition-all"
          data-testid="calculate-ideal-button"
        >
          <Calculator className="w-5 h-5 mr-2" />
          {isCalculating ? 'Calculando...' : 'Calcular Dieta Ideal'}
        </Button>
        
        <Button
          onClick={onCalculate}
          disabled={isCalculating || !weight || selectedFoods.length === 0}
          variant="outline"
          className="w-full h-12 text-sm font-medium border-2 border-stone-300 rounded-2xl"
          data-testid="calculate-button"
        >
          Analisar Dieta Atual
        </Button>
        
        <p className="text-xs text-center text-stone-500 px-4">
          💡 <strong>Dieta Ideal:</strong> ajusta automaticamente as quantidades para atingir as necessidades exatas do animal baseado no peso
        </p>
      </div>

      {/* Food Selector Modal */}
      {showFoodSelector && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowFoodSelector(false)}>
          <div className="bg-white w-full rounded-t-3xl max-h-[85vh] overflow-y-auto pb-safe" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-stone-200 px-5 py-4 rounded-t-3xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-stone-900">Adicionar Alimento</h3>
                <Button
                  onClick={() => setShowFoodSelector(false)}
                  variant="ghost"
                  size="sm"
                  className="-mr-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="p-5 space-y-6">
              {/* Proteins */}
              <div>
                <h4 className="text-sm font-bold text-stone-700 mb-3 uppercase tracking-wider">Proteínas</h4>
                <div className="space-y-2">
                  {proteins.map(food => (
                    <button
                      key={food.id}
                      onClick={() => {
                        onAddFood(food.id);
                        setShowFoodSelector(false);
                      }}
                      className="w-full text-left p-4 bg-white border-2 border-stone-200 hover:border-amber-500 hover:bg-amber-50 rounded-xl transition-all active:scale-[0.98]"
                      data-testid={`add-food-${food.id}`}
                    >
                      <div className="font-medium text-stone-900">{food.name}</div>
                      <div className="text-xs text-stone-500 mt-1">{food.kcal_per_100g} kcal/100g</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fruits */}
              {species === 'canid' && fruits.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-stone-700 mb-3 uppercase tracking-wider">Frutas</h4>
                  <div className="space-y-2">
                    {fruits.map(food => (
                      <button
                        key={food.id}
                        onClick={() => {
                          onAddFood(food.id);
                          setShowFoodSelector(false);
                        }}
                        className="w-full text-left p-4 bg-white border-2 border-stone-200 hover:border-amber-500 hover:bg-amber-50 rounded-xl transition-all active:scale-[0.98]"
                        data-testid={`add-food-${food.id}`}
                      >
                        <div className="font-medium text-stone-900">{food.name}</div>
                        <div className="text-xs text-stone-500 mt-1">{food.kcal_per_100g} kcal/100g</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Supplements */}
              {supplements.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-stone-700 mb-3 uppercase tracking-wider">Suplementos</h4>
                  <div className="space-y-2">
                    {supplements.map(food => (
                      <button
                        key={food.id}
                        onClick={() => {
                          onAddFood(food.id);
                          setShowFoodSelector(false);
                        }}
                        className="w-full text-left p-4 bg-white border-2 border-stone-200 hover:border-amber-500 hover:bg-amber-50 rounded-xl transition-all active:scale-[0.98]"
                        data-testid={`add-food-${food.id}`}
                      >
                        <div className="font-medium text-stone-900">{food.name}</div>
                        <div className="text-xs text-stone-500 mt-1">{food.kcal_per_gram} kcal/g</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ResultsDashboard({ species, weight, lifeStage, activityLevel, results, onBack, onPercentageChange, showAdjustment, setShowAdjustment }) {
  const speciesName = species === 'canid' ? 'Canídeo' : 'Felino';
  const balanceColor = results.balance_status === 'adequate' ? 'text-emerald-700' : 
                       results.balance_status === 'deficit' ? 'text-amber-700' : 'text-rose-700';
  const balanceBg = results.balance_status === 'adequate' ? 'bg-emerald-100' : 
                    results.balance_status === 'deficit' ? 'bg-amber-100' : 'bg-rose-100';
  const balanceIcon = results.balance_status === 'adequate' ? CheckCircle2 : 
                      results.balance_status === 'deficit' ? TrendingUp : TrendingDown;
  const BalanceIcon = balanceIcon;

  const chartData = results.foods_breakdown.map((food, idx) => ({
    name: food.food_name,
    value: food.percentage,
    kcal: food.kcal_provided
  }));

  const [showTechnicalReport, setShowTechnicalReport] = useState(false);

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Back button */}
      <Button
        onClick={onBack}
        variant="ghost"
        size="sm"
        className="text-stone-600 -ml-2"
        data-testid="back-button"
      >
        <ChevronLeft className="w-4 h-4 mr-1" /> Editar Dados
      </Button>

      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-stone-900" style={{fontFamily: 'Manrope, sans-serif'}}>
          Resultados
        </h2>
        <p className="text-sm text-stone-600">{speciesName} • {weight} kg • {lifeStage === 'puppy' ? 'Filhote' : 'Adulto'}</p>
      </div>

      {/* Energy Cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-white border border-stone-200 rounded-2xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-amber-100 p-1.5 rounded-lg">
              <Activity className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <div className="text-2xl font-mono font-bold text-amber-700" data-testid="rer-value">
            {results.rer.toFixed(0)}
          </div>
          <p className="text-[10px] text-stone-500 mt-1 uppercase tracking-wider">RER kcal</p>
        </Card>

        <Card className="bg-white border border-stone-200 rounded-2xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-amber-100 p-1.5 rounded-lg">
              <TrendingUp className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <div className="text-2xl font-mono font-bold text-amber-700" data-testid="mer-value">
            {results.mer.toFixed(0)}
          </div>
          <p className="text-[10px] text-stone-500 mt-1 uppercase tracking-wider">MER kcal</p>
        </Card>

        <Card className="bg-white border border-stone-200 rounded-2xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-amber-100 p-1.5 rounded-lg">
              <Utensils className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <div className="text-2xl font-mono font-bold text-amber-700" data-testid="intake-value">
            {results.total_kcal_intake.toFixed(0)}
          </div>
          <p className="text-[10px] text-stone-500 mt-1 uppercase tracking-wider">Ingestão</p>
        </Card>
      </div>

      {/* Daily Consumption Card */}
      <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Scale className="w-5 h-5 text-amber-600" />
            Consumo Diário Total
          </h3>
          {results.balance_status === 'adequate' && (
            <div className="bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full">
              ✓ IDEAL
            </div>
          )}
        </div>
        
        {results.balance_status === 'adequate' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mb-4">
            <p className="text-xs text-emerald-800 font-medium">
              🎯 Dieta calculada para <strong>{weight} kg</strong> - atingindo exatamente <strong>{results.mer.toFixed(0)} kcal/dia</strong> necessários para este animal!
            </p>
          </div>
        )}
        
        <div className="space-y-3">
          {results.foods_breakdown.map((food, idx) => (
            <div key={food.food_id} className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-amber-200/50" data-testid={`daily-consumption-${food.food_id}`}>
              <div className="flex items-start justify-between mb-2">
                <span className="font-semibold text-stone-900 text-sm flex-1">{food.food_name}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold text-amber-700">
                  {food.amount_grams.toFixed(0)}
                </span>
                <span className="text-sm text-stone-600 font-medium">
                  {food.food_id === 'pet_milk' ? 'ml/dia' : 'g/dia'}
                </span>
              </div>
              <div className="mt-2 text-xs text-stone-500">
                {food.kcal_provided.toFixed(1)} kcal ({food.percentage.toFixed(1)}% da dieta)
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-4 pt-4 border-t border-amber-200">
          <div className="flex items-center justify-between text-sm">
            <span className="text-stone-600 font-medium">Total diário:</span>
            <span className="text-amber-900 font-bold font-mono">{results.total_kcal_intake.toFixed(0)} kcal</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-1">
            <span className="text-stone-600 font-medium">Meta (MER):</span>
            <span className="text-amber-900 font-bold font-mono">{results.mer.toFixed(0)} kcal</span>
          </div>
        </div>
      </Card>

      {/* Balance Status */}
      <Card className={`${balanceBg} border-2 ${balanceColor.replace('text-', 'border-')} rounded-2xl shadow-sm p-5`}>
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white/70 rounded-xl">
            <BalanceIcon className={`w-6 h-6 ${balanceColor}`} />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-stone-800 mb-1">
              <span className={balanceColor}>{results.balance_percentage >= 0 ? '+' : ''}{results.balance_percentage.toFixed(1)}%</span>
            </h3>
            <p className="text-sm text-stone-700" data-testid="balance-suggestion">{results.adjustment_suggestion}</p>
          </div>
        </div>
      </Card>

      {/* Chart */}
      <Card className="bg-white border border-stone-200 rounded-2xl shadow-sm p-5">
        <h3 className="text-base font-semibold text-stone-800 mb-4">Distribuição Calórica</h3>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
              label={(entry) => `${entry.value.toFixed(0)}%`}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </Card>

      {/* Food Breakdown */}
      <Card className="bg-white border border-stone-200 rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-stone-800">Detalhamento</h3>
          <Button
            onClick={() => setShowAdjustment(!showAdjustment)}
            variant="outline"
            size="sm"
            className="text-xs h-8"
            data-testid="toggle-adjustment-mode"
          >
            {showAdjustment ? 'Bloquear' : 'Ajustar %'}
          </Button>
        </div>
        <div className="space-y-4">
          {results.foods_breakdown.map((food, idx) => (
            <div key={food.food_id} className="space-y-2" data-testid={`food-breakdown-${food.food_id}`}>
              <div className="flex items-center justify-between">
                <span className="font-medium text-stone-900 text-sm">{food.food_name}</span>
                <span className="text-xs text-stone-500">{food.amount_grams.toFixed(1)}g</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-stone-100 rounded-full h-2 overflow-hidden">
                  <div 
                    className="h-full bg-amber-600 transition-all duration-300"
                    style={{ width: `${food.percentage}%` }}
                  ></div>
                </div>
                <span className="text-sm font-mono font-bold text-amber-700 w-12 text-right">
                  {food.percentage.toFixed(0)}%
                </span>
              </div>
              <div className="text-xs text-stone-500">
                {food.kcal_provided.toFixed(1)} kcal
              </div>
              {showAdjustment && (
                <div className="pt-2">
                  <Slider
                    value={[food.percentage]}
                    onValueChange={(value) => onPercentageChange(idx, value[0])}
                    max={100}
                    step={1}
                    className="accent-amber-600"
                    data-testid={`percentage-slider-${food.food_id}`}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Technical Report Button */}
      <Button
        onClick={() => setShowTechnicalReport(true)}
        variant="outline"
        className="w-full h-12 text-sm font-medium border-2 border-stone-300 rounded-2xl"
      >
        <Info className="w-4 h-4 mr-2" />
        Ver Relatório Técnico Completo
      </Button>

      {/* Technical Report Modal */}
      {showTechnicalReport && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowTechnicalReport(false)}>
          <div className="bg-white w-full rounded-t-3xl max-h-[85vh] overflow-y-auto pb-safe" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-stone-200 px-5 py-4 rounded-t-3xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-stone-900">Relatório Técnico</h3>
                <Button
                  onClick={() => setShowTechnicalReport(false)}
                  variant="ghost"
                  size="sm"
                  className="-mr-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="p-5 space-y-4 text-sm font-mono text-stone-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <strong className="block text-stone-900">Espécie:</strong>
                  {speciesName}
                </div>
                <div>
                  <strong className="block text-stone-900">Peso:</strong>
                  {weight} kg
                </div>
                <div>
                  <strong className="block text-stone-900">Fase:</strong>
                  {lifeStage === 'puppy' ? 'Filhote' : 'Adulto'}
                </div>
                <div>
                  <strong className="block text-stone-900">Atividade:</strong>
                  {activityLevel === 'low' ? 'Baixa' : activityLevel === 'moderate' ? 'Moderada' : 'Alta'}
                </div>
              </div>
              <hr className="border-stone-200" />
              <div className="space-y-2">
                <div>
                  <strong className="block text-stone-900">RER (70 × peso^0.75):</strong>
                  {results.rer.toFixed(2)} kcal/dia
                </div>
                <div>
                  <strong className="block text-stone-900">MER (RER × fator):</strong>
                  {results.mer.toFixed(2)} kcal/dia
                </div>
                <div>
                  <strong className="block text-stone-900">Ingestão Total:</strong>
                  {results.total_kcal_intake.toFixed(2)} kcal/dia
                </div>
                <div>
                  <strong className="block text-stone-900">Balanço:</strong>
                  {results.energy_balance >= 0 ? '+' : ''}{results.energy_balance.toFixed(2)} kcal/dia ({results.balance_percentage >= 0 ? '+' : ''}{results.balance_percentage.toFixed(2)}%)
                </div>
              </div>
              <hr className="border-stone-200" />
              <div>
                <strong className="block text-stone-900 mb-2">Alimentos:</strong>
                <ul className="space-y-1 text-xs">
                  {results.foods_breakdown.map(food => (
                    <li key={food.food_id} className="pl-2 border-l-2 border-amber-600">
                      {food.food_name}: {food.amount_grams.toFixed(1)}g = {food.kcal_provided.toFixed(1)} kcal ({food.percentage.toFixed(1)}%)
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;