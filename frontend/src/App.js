import React, { useState, useEffect } from 'react';
import '@/App.css';
import axios from 'axios';
import { Calculator, Scale, Activity, Utensils, TrendingUp, TrendingDown, Minus, AlertCircle, CheckCircle2, PawPrint, ChevronRight } from 'lucide-react';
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
  const [adjustmentMode, setAdjustmentMode] = useState(false);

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
  };

  const handleRemoveFood = (foodId) => {
    setSelectedFoods(selectedFoods.filter(f => f.food_id !== foodId));
  };

  const handleAmountChange = (foodId, newAmount) => {
    setSelectedFoods(selectedFoods.map(f => 
      f.food_id === foodId ? { ...f, amount_grams: parseFloat(newAmount) || 0 } : f
    ));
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
      toast.success('Cálculo realizado com sucesso!');
    } catch (error) {
      console.error('Erro ao calcular:', error);
      toast.error(error.response?.data?.detail || 'Erro ao calcular nutrição');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleAdjustPortions = async (newPercentages) => {
    if (!results) return;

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
      toast.success('Porções ajustadas!');
    } catch (error) {
      console.error('Erro ao ajustar porções:', error);
      toast.error('Erro ao ajustar porções');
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

    await handleAdjustPortions(newPercentages);
  };

  const resetCalculator = () => {
    setStep('species');
    setSpecies(null);
    setWeight('');
    setLifeStage('adult');
    setActivityLevel('moderate');
    setSelectedFoods([]);
    setResults(null);
    setAdjustmentMode(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-amber-50/30">
      {/* Texture overlay */}
      <div className="bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] pointer-events-none fixed inset-0 z-0"></div>
      
      <div className="relative z-10">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-stone-200 sticky top-0 z-20">
          <div className="container mx-auto px-4 py-4 md:py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-amber-600 p-2 rounded-lg">
                  <PawPrint className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-stone-900" style={{fontFamily: 'Manrope, sans-serif'}}>WildNutri Calc</h1>
                  <p className="text-xs text-stone-500 uppercase tracking-wider font-semibold">Sistema de Cálculo Nutricional</p>
                </div>
              </div>
              {step !== 'species' && (
                <Button
                  onClick={resetCalculator}
                  variant="ghost"
                  className="text-stone-600 hover:text-stone-900 hover:bg-stone-100"
                  data-testid="reset-button"
                >
                  Novo Cálculo
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8 md:py-12">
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
              isCalculating={isCalculating}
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
              adjustmentMode={adjustmentMode}
              setAdjustmentMode={setAdjustmentMode}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function SpeciesSelection({ onSelect }) {
  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <h2 className="text-4xl md:text-5xl font-bold text-stone-900 mb-4" style={{fontFamily: 'Manrope, sans-serif'}}>
          Selecione a Espécie
        </h2>
        <p className="text-base text-stone-600">Escolha entre canídeos ou felinos silvestres para iniciar o cálculo nutricional</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Card
          className="cursor-pointer group relative overflow-hidden rounded-2xl border-2 border-transparent hover:border-amber-500 transition-all duration-300 hover:shadow-2xl"
          onClick={() => onSelect('canid')}
          data-testid="species-canid-card"
        >
          <div className="relative h-80 overflow-hidden">
            <img
              src="https://images.pexels.com/photos/682361/pexels-photo-682361.jpeg"
              alt="Canídeo Silvestre"
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/90 via-stone-900/50 to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h3 className="text-3xl font-bold text-white mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Canídeos</h3>
              <p className="text-stone-200 text-sm mb-4">Dieta mista: proteína animal + frutas</p>
              <div className="flex items-center text-amber-400 font-semibold">
                <span>Selecionar</span>
                <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-2 transition-transform" />
              </div>
            </div>
          </div>
        </Card>

        <Card
          className="cursor-pointer group relative overflow-hidden rounded-2xl border-2 border-transparent hover:border-amber-500 transition-all duration-300 hover:shadow-2xl"
          onClick={() => onSelect('felid')}
          data-testid="species-felid-card"
        >
          <div className="relative h-80 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1759427596880-e0d310dc865e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzOTB8MHwxfHNlYXJjaHwyfHx3aWxkJTIwamFndWFyJTIwcG9ydHJhaXQlMjBuYXR1cmV8ZW58MHx8fHwxNzY5NzA1ODQzfDA&ixlib=rb-4.1.0&q=85"
              alt="Felino Silvestre"
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/90 via-stone-900/50 to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h3 className="text-3xl font-bold text-white mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Felinos</h3>
              <p className="text-stone-200 text-sm mb-4">Carnívoros estritos: apenas proteína animal</p>
              <div className="flex items-center text-amber-400 font-semibold">
                <span>Selecionar</span>
                <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-2 transition-transform" />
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
  isCalculating
}) {
  const speciesName = species === 'canid' ? 'Canídeo' : 'Felino';
  const proteins = availableFoods.filter(f => f.category === 'protein');
  const fruits = availableFoods.filter(f => f.category === 'fruit');
  const supplements = availableFoods.filter(f => f.category === 'supplement');

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl md:text-4xl font-bold text-stone-900 mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>
          Dados do {speciesName}
        </h2>
        <p className="text-stone-600">Preencha as informações e selecione os alimentos</p>
      </div>

      <div className="space-y-6">
        {/* Animal Data Card */}
        <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
          <h3 className="text-xl font-semibold text-stone-800 mb-6 flex items-center gap-2">
            <Scale className="w-5 h-5 text-amber-600" />
            Informações do Animal
          </h3>
          
          <div className="grid md:grid-cols-3 gap-6">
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
                className="bg-white border border-stone-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-lg"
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
                  className="bg-white border border-stone-200 focus:border-amber-500"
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
                  className="bg-white border border-stone-200 focus:border-amber-500"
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

        {/* Food Selection Card */}
        <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
          <h3 className="text-xl font-semibold text-stone-800 mb-6 flex items-center gap-2">
            <Utensils className="w-5 h-5 text-amber-600" />
            Seleção de Alimentos
          </h3>

          {/* Proteins */}
          <div className="mb-6">
            <h4 className="text-sm font-bold text-stone-700 mb-3 uppercase tracking-wider">Proteínas</h4>
            <div className="grid md:grid-cols-2 gap-3">
              {proteins.map(food => (
                <Button
                  key={food.id}
                  onClick={() => onAddFood(food.id)}
                  variant="outline"
                  className="justify-start text-left h-auto py-3 border-stone-200 hover:border-amber-500 hover:bg-amber-50 transition-all"
                  data-testid={`add-food-${food.id}`}
                >
                  <div className="flex-1">
                    <div className="font-medium text-stone-900">{food.name}</div>
                    <div className="text-xs text-stone-500">{food.kcal_per_100g} kcal/100g</div>
                  </div>
                </Button>
              ))}
            </div>
          </div>

          {/* Fruits (only for canids) */}
          {species === 'canid' && fruits.length > 0 && (
            <div className="mb-6">
              <h4 className="text-sm font-bold text-stone-700 mb-3 uppercase tracking-wider">Frutas</h4>
              <div className="grid md:grid-cols-2 gap-3">
                {fruits.map(food => (
                  <Button
                    key={food.id}
                    onClick={() => onAddFood(food.id)}
                    variant="outline"
                    className="justify-start text-left h-auto py-3 border-stone-200 hover:border-amber-500 hover:bg-amber-50 transition-all"
                    data-testid={`add-food-${food.id}`}
                  >
                    <div className="flex-1">
                      <div className="font-medium text-stone-900">{food.name}</div>
                      <div className="text-xs text-stone-500">{food.kcal_per_100g} kcal/100g</div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Supplements */}
          {supplements.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-stone-700 mb-3 uppercase tracking-wider">Suplementos</h4>
              <div className="grid md:grid-cols-2 gap-3">
                {supplements.map(food => (
                  <Button
                    key={food.id}
                    onClick={() => onAddFood(food.id)}
                    variant="outline"
                    className="justify-start text-left h-auto py-3 border-stone-200 hover:border-amber-500 hover:bg-amber-50 transition-all"
                    data-testid={`add-food-${food.id}`}
                  >
                    <div className="flex-1">
                      <div className="font-medium text-stone-900">{food.name}</div>
                      <div className="text-xs text-stone-500">{food.kcal_per_gram} kcal/g</div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Selected Foods */}
        {selectedFoods.length > 0 && (
          <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
            <h3 className="text-xl font-semibold text-stone-800 mb-6">Alimentos Selecionados</h3>
            <div className="space-y-4">
              {selectedFoods.map(food => (
                <div key={food.food_id} className="flex items-center gap-4 p-4 bg-stone-50 rounded-lg" data-testid={`selected-food-${food.food_id}`}>
                  <div className="flex-1">
                    <div className="font-medium text-stone-900">{food.food_name}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Input
                      type="number"
                      step="1"
                      min="0"
                      value={food.amount_grams}
                      onChange={(e) => onAmountChange(food.food_id, e.target.value)}
                      className="w-24 text-center"
                      data-testid={`amount-input-${food.food_id}`}
                    />
                    <span className="text-sm text-stone-500">gramas</span>
                    <Button
                      onClick={() => onRemoveFood(food.food_id)}
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                      data-testid={`remove-food-${food.food_id}`}
                    >
                      Remover
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Calculate Button */}
        <div className="flex justify-center pt-4">
          <Button
            onClick={onCalculate}
            disabled={isCalculating || !weight || selectedFoods.length === 0}
            className="bg-stone-900 text-stone-50 hover:bg-stone-800 shadow-lg rounded-lg px-8 py-6 text-lg font-semibold transition-all hover:shadow-xl active:scale-95"
            data-testid="calculate-button"
          >
            <Calculator className="w-5 h-5 mr-2" />
            {isCalculating ? 'Calculando...' : 'Calcular Necessidades Nutricionais'}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ResultsDashboard({ species, weight, lifeStage, activityLevel, results, onBack, onPercentageChange, adjustmentMode, setAdjustmentMode }) {
  const speciesName = species === 'canid' ? 'Canídeo' : 'Felino';
  const balanceColor = results.balance_status === 'adequate' ? 'text-emerald-700' : 
                       results.balance_status === 'deficit' ? 'text-amber-700' : 'text-rose-700';
  const balanceIcon = results.balance_status === 'adequate' ? CheckCircle2 : 
                      results.balance_status === 'deficit' ? TrendingUp : TrendingDown;
  const BalanceIcon = balanceIcon;

  const chartData = results.foods_breakdown.map((food, idx) => ({
    name: food.food_name,
    value: food.percentage,
    kcal: food.kcal_provided
  }));

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <Button
          onClick={onBack}
          variant="ghost"
          className="mb-4 text-stone-600 hover:text-stone-900"
          data-testid="back-button"
        >
          ← Voltar aos Dados
        </Button>
        <h2 className="text-3xl md:text-4xl font-bold text-stone-900 mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>
          Resultados da Análise Nutricional
        </h2>
        <p className="text-stone-600">{speciesName} • {weight} kg • {lifeStage === 'puppy' ? 'Filhote' : 'Adulto'}</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* RER Card */}
        <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-amber-100 p-2 rounded-lg">
              <Activity className="w-5 h-5 text-amber-600" />
            </div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">RER</h3>
          </div>
          <div className="text-3xl md:text-4xl font-mono font-bold text-amber-700" data-testid="rer-value">
            {results.rer.toFixed(1)}
          </div>
          <p className="text-xs text-stone-500 mt-1">kcal/dia (repouso)</p>
        </Card>

        {/* MER Card */}
        <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-amber-100 p-2 rounded-lg">
              <TrendingUp className="w-5 h-5 text-amber-600" />
            </div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">MER</h3>
          </div>
          <div className="text-3xl md:text-4xl font-mono font-bold text-amber-700" data-testid="mer-value">
            {results.mer.toFixed(1)}
          </div>
          <p className="text-xs text-stone-500 mt-1">kcal/dia (manutenção)</p>
        </Card>

        {/* Intake Card */}
        <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-amber-100 p-2 rounded-lg">
              <Utensils className="w-5 h-5 text-amber-600" />
            </div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">Ingestão</h3>
          </div>
          <div className="text-3xl md:text-4xl font-mono font-bold text-amber-700" data-testid="intake-value">
            {results.total_kcal_intake.toFixed(1)}
          </div>
          <p className="text-xs text-stone-500 mt-1">kcal/dia</p>
        </Card>
      </div>

      {/* Balance Status */}
      <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6 mb-8">
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-lg ${
            results.balance_status === 'adequate' ? 'bg-emerald-100' :
            results.balance_status === 'deficit' ? 'bg-amber-100' : 'bg-rose-100'
          }`}>
            <BalanceIcon className={`w-6 h-6 ${balanceColor}`} />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-stone-800 mb-2">
              Balanço Energético: <span className={balanceColor}>{results.balance_percentage >= 0 ? '+' : ''}{results.balance_percentage.toFixed(1)}%</span>
            </h3>
            <p className="text-stone-600" data-testid="balance-suggestion">{results.adjustment_suggestion}</p>
          </div>
        </div>
      </Card>

      {/* Charts and Details */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
          <h3 className="text-xl font-semibold text-stone-800 mb-6">Distribuição Calórica</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: ${entry.value.toFixed(1)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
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
        <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-stone-800">Detalhamento por Alimento</h3>
            <Button
              onClick={() => setAdjustmentMode(!adjustmentMode)}
              variant="outline"
              size="sm"
              className="text-xs"
              data-testid="toggle-adjustment-mode"
            >
              {adjustmentMode ? 'Bloquear' : 'Ajustar %'}
            </Button>
          </div>
          <div className="space-y-4">
            {results.foods_breakdown.map((food, idx) => (
              <div key={food.food_id} className="space-y-2" data-testid={`food-breakdown-${food.food_id}`}>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-stone-900 text-sm">{food.food_name}</span>
                  <span className="text-xs text-stone-500">{food.amount_grams.toFixed(1)}g</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-stone-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className="h-full bg-amber-600 transition-all duration-300"
                      style={{ width: `${food.percentage}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-mono font-bold text-amber-700 w-12 text-right">
                    {food.percentage.toFixed(1)}%
                  </span>
                </div>
                <div className="text-xs text-stone-500">
                  {food.kcal_provided.toFixed(1)} kcal
                </div>
                {adjustmentMode && (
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
      </div>

      {/* Technical Report */}
      <Card className="bg-white border border-stone-200 rounded-xl shadow-sm p-6 mt-6">
        <h3 className="text-xl font-semibold text-stone-800 mb-6 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-amber-600" />
          Relatório Técnico Detalhado
        </h3>
        <div className="space-y-4 text-sm font-mono text-stone-700">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <strong>Espécie:</strong> {speciesName}
            </div>
            <div>
              <strong>Peso:</strong> {weight} kg
            </div>
            <div>
              <strong>Fase de Vida:</strong> {lifeStage === 'puppy' ? 'Filhote/Crescimento' : 'Adulto'}
            </div>
            <div>
              <strong>Nível de Atividade:</strong> {activityLevel === 'low' ? 'Pouco Ativo' : activityLevel === 'moderate' ? 'Moderado' : 'Muito Ativo'}
            </div>
          </div>
          <hr className="border-stone-200" />
          <div>
            <strong>RER (70 × peso^0.75):</strong> {results.rer.toFixed(2)} kcal/dia
          </div>
          <div>
            <strong>MER (RER × fator):</strong> {results.mer.toFixed(2)} kcal/dia
          </div>
          <div>
            <strong>Ingestão Total:</strong> {results.total_kcal_intake.toFixed(2)} kcal/dia
          </div>
          <div>
            <strong>Balanço Energético:</strong> {results.energy_balance >= 0 ? '+' : ''}{results.energy_balance.toFixed(2)} kcal/dia ({results.balance_percentage >= 0 ? '+' : ''}{results.balance_percentage.toFixed(2)}%)
          </div>
          <hr className="border-stone-200" />
          <div>
            <strong>Alimentos:</strong>
            <ul className="list-disc list-inside mt-2 space-y-1">
              {results.foods_breakdown.map(food => (
                <li key={food.food_id}>
                  {food.food_name}: {food.amount_grams.toFixed(1)}g = {food.kcal_provided.toFixed(1)} kcal ({food.percentage.toFixed(1)}%)
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default App;