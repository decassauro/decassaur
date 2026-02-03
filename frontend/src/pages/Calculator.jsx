import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint, Check } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const K_CONSTANT = 49;

// Food options with their properties
const FOOD_OPTIONS = {
  sucedaneo: {
    id: "sucedaneo",
    name: "Sucedâneo",
    description: "Fórmula láctea (1079 kcal base)",
    color: "chart-1",
    kcal_base: 1079,
    volume_base: 700
  },
  papa: {
    id: "papa",
    name: "Papa de Tamanduá",
    description: "Dieta completa (1409 kcal base)",
    color: "chart-2",
    kcal_base: 1409,
    volume_base: 1249
  },
  leite: {
    id: "leite",
    name: "Leite Diluído",
    description: "Leite de cabra ou PetMilk",
    color: "chart-3",
    kcal_per_g: 5.30
  },
  racao_tamandua: {
    id: "racao_tamandua",
    name: "Ração de Tamanduá",
    description: "324 kcal/100g",
    color: "chart-4",
    kcal_per_g: 3.24
  },
  racao_gato: {
    id: "racao_gato",
    name: "Ração de Gato",
    description: "373 kcal/100g",
    color: "chart-5",
    kcal_per_g: 3.73
  }
};

export default function CalculatorPage() {
  const [mode, setMode] = useState("quick"); // "quick" or "registered"
  const [animals, setAnimals] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [manualWeight, setManualWeight] = useState("");
  const [activityFactor, setActivityFactor] = useState("adulto");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Selected foods
  const [selectedFoods, setSelectedFoods] = useState({
    sucedaneo: false,
    papa: true,
    leite: true,
    racao_tamandua: true,
    racao_gato: false
  });

  // Energy distribution (percentages for selected foods)
  const [distribution, setDistribution] = useState({
    sucedaneo_pct: 0,
    papa_pct: 50,
    leite_pct: 30,
    racao_tamandua_pct: 20,
    racao_gato_pct: 0
  });

  // Milk dilution settings
  const [milkType, setMilkType] = useState("leite_cabra");
  const [waterRatio, setWaterRatio] = useState(100);

  const activityFactors = {
    adulto: { value: 1, label: "Adulto Saudável", description: "Animal adulto em condições normais" },
    manutencao: { value: 2, label: "Manutenção", description: "Animal em fase de manutenção" },
    jovem_doente: { value: 3, label: "Jovem / Doente", description: "Filhote ou animal em recuperação" }
  };

  const milkTypes = {
    leite_cabra: { name: "Leite de Cabra", kcal_per_g: 5.30 },
    petmilk: { name: "PetMilk", kcal_per_g: 5.27 }
  };

  useEffect(() => {
    const fetchAnimals = async () => {
      try {
        const response = await axios.get(`${API}/animals`);
        setAnimals(response.data);
      } catch (error) {
        console.error("Erro ao carregar animais");
      } finally {
        setLoading(false);
      }
    };
    fetchAnimals();
  }, []);

  // Get current weight based on mode
  const currentWeight = useMemo(() => {
    if (mode === "quick") {
      return parseFloat(manualWeight) || 0;
    }
    return selectedAnimal?.weight_kg || 0;
  }, [mode, manualWeight, selectedAnimal]);

  // Calculate NED
  const ned = useMemo(() => {
    if (currentWeight <= 0) return 0;
    const fa = activityFactors[activityFactor].value;
    return K_CONSTANT * Math.pow(currentWeight, 0.75) * fa;
  }, [currentWeight, activityFactor]);

  // Calculate stomach capacity
  const stomachCapacity = useMemo(() => {
    if (currentWeight <= 0) return { min: 0, max: 0 };
    return {
      min: 25 * currentWeight,
      max: 50 * currentWeight
    };
  }, [currentWeight]);

  // Auto-distribute when foods are selected/deselected
  useEffect(() => {
    const activeCount = Object.entries(selectedFoods).filter(([_, v]) => v).length;
    if (activeCount === 0) return;

    const equalShare = Math.floor(100 / activeCount);
    const newDist = {
      sucedaneo_pct: selectedFoods.sucedaneo ? equalShare : 0,
      papa_pct: selectedFoods.papa ? equalShare : 0,
      leite_pct: selectedFoods.leite ? equalShare : 0,
      racao_tamandua_pct: selectedFoods.racao_tamandua ? equalShare : 0,
      racao_gato_pct: selectedFoods.racao_gato ? equalShare : 0
    };

    // Adjust to make sure it sums to 100
    const total = Object.values(newDist).reduce((a, b) => a + b, 0);
    if (total < 100) {
      const firstActive = Object.entries(selectedFoods).find(([_, v]) => v)?.[0];
      if (firstActive) {
        newDist[`${firstActive}_pct`] += (100 - total);
      }
    }

    setDistribution(newDist);
  }, [selectedFoods]);

  // Calculate diet details
  const dietDetails = useMemo(() => {
    if (currentWeight <= 0 || ned === 0) return null;

    const details = {
      items: [],
      total_volume: 0,
      total_kcal: 0
    };

    // Sucedâneo
    if (selectedFoods.sucedaneo && distribution.sucedaneo_pct > 0) {
      const targetKcal = ned * (distribution.sucedaneo_pct / 100);
      const scaleFactor = targetKcal / FOOD_OPTIONS.sucedaneo.kcal_base;
      const volume = FOOD_OPTIONS.sucedaneo.volume_base * scaleFactor;
      details.items.push({
        id: "sucedaneo",
        name: "Sucedâneo",
        color: "chart-1",
        kcal: targetKcal,
        volume: volume,
        scale: scaleFactor,
        unit: "ml"
      });
      details.total_volume += volume;
      details.total_kcal += targetKcal;
    }

    // Papa
    if (selectedFoods.papa && distribution.papa_pct > 0) {
      const targetKcal = ned * (distribution.papa_pct / 100);
      const scaleFactor = targetKcal / FOOD_OPTIONS.papa.kcal_base;
      const volume = FOOD_OPTIONS.papa.volume_base * scaleFactor;
      details.items.push({
        id: "papa",
        name: "Papa de Tamanduá",
        color: "chart-2",
        kcal: targetKcal,
        volume: volume,
        scale: scaleFactor,
        unit: "ml"
      });
      details.total_volume += volume;
      details.total_kcal += targetKcal;
    }

    // Leite diluído
    if (selectedFoods.leite && distribution.leite_pct > 0) {
      const targetKcal = ned * (distribution.leite_pct / 100);
      const milkInfo = milkTypes[milkType];
      const milkGrams = targetKcal / milkInfo.kcal_per_g;
      const waterMl = milkGrams * (waterRatio / 100);
      const totalVolume = milkGrams + waterMl;
      const density = targetKcal / totalVolume;

      details.items.push({
        id: "leite",
        name: milkInfo.name,
        color: "chart-3",
        kcal: targetKcal,
        volume: totalVolume,
        milk_grams: milkGrams,
        water_ml: waterMl,
        density: density,
        unit: "ml"
      });
      details.total_volume += totalVolume;
      details.total_kcal += targetKcal;
    }

    // Ração de tamanduá
    if (selectedFoods.racao_tamandua && distribution.racao_tamandua_pct > 0) {
      const targetKcal = ned * (distribution.racao_tamandua_pct / 100);
      const grams = targetKcal / FOOD_OPTIONS.racao_tamandua.kcal_per_g;
      details.items.push({
        id: "racao_tamandua",
        name: "Ração de Tamanduá",
        color: "chart-4",
        kcal: targetKcal,
        grams: grams,
        volume: grams,
        unit: "g"
      });
      details.total_volume += grams;
      details.total_kcal += targetKcal;
    }

    // Ração de gato
    if (selectedFoods.racao_gato && distribution.racao_gato_pct > 0) {
      const targetKcal = ned * (distribution.racao_gato_pct / 100);
      const grams = targetKcal / FOOD_OPTIONS.racao_gato.kcal_per_g;
      details.items.push({
        id: "racao_gato",
        name: "Ração de Gato",
        color: "chart-5",
        kcal: targetKcal,
        grams: grams,
        volume: grams,
        unit: "g"
      });
      details.total_volume += grams;
      details.total_kcal += targetKcal;
    }

    return details;
  }, [currentWeight, ned, selectedFoods, distribution, milkType, waterRatio]);

  // Volume status
  const volumeStatus = useMemo(() => {
    if (!dietDetails || !stomachCapacity.max) return "safe";
    const percentage = (dietDetails.total_volume / stomachCapacity.max) * 100;
    if (percentage > 100) return "danger";
    if (percentage > 80) return "warning";
    return "safe";
  }, [dietDetails, stomachCapacity]);

  // Adjust distribution slider
  const adjustDistribution = (key, value) => {
    if (!selectedFoods[key.replace("_pct", "")]) return;
    
    const newDistribution = { ...distribution, [key]: value };
    const activeKeys = Object.entries(selectedFoods)
      .filter(([_, v]) => v)
      .map(([k]) => `${k}_pct`);
    
    const total = activeKeys.reduce((sum, k) => sum + newDistribution[k], 0);
    
    if (total > 100) {
      const excess = total - 100;
      const otherKeys = activeKeys.filter(k => k !== key && newDistribution[k] > 0);
      const otherTotal = otherKeys.reduce((a, k) => a + newDistribution[k], 0);
      
      otherKeys.forEach(k => {
        const reduction = (newDistribution[k] / otherTotal) * excess;
        newDistribution[k] = Math.max(0, newDistribution[k] - reduction);
      });
    }
    
    setDistribution(newDistribution);
  };

  const toggleFood = (foodId) => {
    setSelectedFoods(prev => ({ ...prev, [foodId]: !prev[foodId] }));
  };

  const resetAll = () => {
    setManualWeight("");
    setActivityFactor("adulto");
    setSelectedFoods({
      sucedaneo: false,
      papa: true,
      leite: true,
      racao_tamandua: true,
      racao_gato: false
    });
    setWaterRatio(100);
  };

  const saveCalculation = async () => {
    if (mode === "quick") {
      toast.info("Cadastre o animal primeiro para salvar no histórico");
      return;
    }
    
    if (!selectedAnimal) {
      toast.error("Selecione um animal");
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/calculate/full-diet`, {
        animal_id: selectedAnimal.id,
        weight_kg: selectedAnimal.weight_kg,
        activity_factor: activityFactor,
        energy_distribution: distribution,
        milk_dilution: {
          milk_type: milkType,
          water_ml: dietDetails?.items.find(i => i.id === "leite")?.water_ml || 0
        }
      });
      toast.success("Cálculo salvo no histórico!");
    } catch (error) {
      toast.error("Erro ao salvar cálculo");
    } finally {
      setSaving(false);
    }
  };

  const totalDistribution = Object.entries(distribution)
    .filter(([key]) => selectedFoods[key.replace("_pct", "")])
    .reduce((sum, [_, value]) => sum + value, 0);

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Calculator className="w-8 h-8 text-primary" />
            Calculadora
          </h1>
          <p className="text-muted-foreground mt-1">
            Calcule a necessidade energética e monte a dieta
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={resetAll}
            className="gap-2"
            data-testid="reset-btn"
          >
            <RotateCcw className="w-4 h-4" />
            Resetar
          </Button>
          {mode === "registered" && (
            <Button 
              className="btn-primary gap-2" 
              onClick={saveCalculation}
              disabled={saving || !selectedAnimal}
              data-testid="save-calculation-btn"
            >
              <Save className="w-4 h-4" />
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          )}
        </div>
      </div>

      {/* Mode Selection */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <Tabs value={mode} onValueChange={setMode} className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-muted">
              <TabsTrigger value="quick" data-testid="tab-quick" className="gap-2">
                <Calculator className="w-4 h-4" />
                Cálculo Rápido
              </TabsTrigger>
              <TabsTrigger value="registered" data-testid="tab-registered" className="gap-2">
                <PawPrint className="w-4 h-4" />
                Animal Cadastrado
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column - Weight & Activity */}
        <div className="lg:col-span-3 space-y-6">
          {/* Weight Input */}
          <Card className="bg-card border-border" data-testid="weight-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Scale className="w-5 h-5 text-primary" />
                {mode === "quick" ? "Peso do Animal" : "Selecionar Animal"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {mode === "quick" ? (
                <div className="space-y-2">
                  <Label htmlFor="weight">Peso (kg)</Label>
                  <Input
                    id="weight"
                    data-testid="weight-input"
                    type="number"
                    step="0.1"
                    min="0.1"
                    placeholder="Ex: 25.5"
                    value={manualWeight}
                    onChange={(e) => setManualWeight(e.target.value)}
                    className="bg-muted border-border text-lg font-mono"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Animal</Label>
                  <Select
                    value={selectedAnimal?.id || ""}
                    onValueChange={(value) => {
                      const animal = animals.find(a => a.id === value);
                      setSelectedAnimal(animal);
                    }}
                  >
                    <SelectTrigger data-testid="animal-select" className="bg-muted border-border">
                      <SelectValue placeholder="Selecione um animal" />
                    </SelectTrigger>
                    <SelectContent>
                      {animals.length === 0 ? (
                        <SelectItem value="none" disabled>Nenhum animal cadastrado</SelectItem>
                      ) : (
                        animals.map((animal) => (
                          <SelectItem key={animal.id} value={animal.id}>
                            {animal.name} - {animal.weight_kg}kg
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {currentWeight > 0 && (
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <p className="text-sm text-muted-foreground">Peso atual:</p>
                  <p className="text-2xl font-mono font-bold text-primary">{currentWeight} kg</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activity Factor */}
          <Card className="bg-card border-border" data-testid="activity-card">
            <CardHeader>
              <CardTitle className="text-lg">Fator de Atividade</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(activityFactors).map(([key, { label, value, description }]) => (
                <div
                  key={key}
                  onClick={() => setActivityFactor(key)}
                  className={`p-4 rounded-xl cursor-pointer transition-all ${
                    activityFactor === key
                      ? "bg-primary/20 border-2 border-primary"
                      : "bg-muted/50 border-2 border-transparent hover:border-muted"
                  }`}
                  data-testid={`activity-${key}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{label}</span>
                    <span className="font-mono font-bold text-primary">FA = {value}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{description}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* NED Result */}
          {currentWeight > 0 && (
            <Card className="bg-card border-border glow-orange" data-testid="ned-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" />
                  Necessidade Diária
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-4">
                  <p className="text-5xl font-mono font-bold text-primary" data-testid="ned-value">
                    {ned.toFixed(0)}
                  </p>
                  <p className="text-muted-foreground mt-2">kcal/dia</p>
                </div>
                <Separator className="my-4" />
                <div className="text-center text-sm font-mono text-muted-foreground">
                  49 × {currentWeight}<sup>0.75</sup> × {activityFactors[activityFactor].value}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Middle Column - Food Selection & Distribution */}
        <div className="lg:col-span-5 space-y-6">
          {/* Food Selection */}
          <Card className="bg-card border-border" data-testid="food-selection-card">
            <CardHeader>
              <CardTitle className="text-lg">Selecione os Alimentos</CardTitle>
              <p className="text-sm text-muted-foreground">
                Escolha quais alimentos usar na dieta
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(FOOD_OPTIONS).map(([key, food]) => (
                <div
                  key={key}
                  onClick={() => toggleFood(key)}
                  className={`p-4 rounded-xl cursor-pointer transition-all flex items-center gap-4 ${
                    selectedFoods[key]
                      ? `bg-${food.color}/10 border-2 border-${food.color}/50`
                      : "bg-muted/30 border-2 border-transparent hover:border-muted"
                  }`}
                  data-testid={`food-toggle-${key}`}
                >
                  <Checkbox 
                    checked={selectedFoods[key]} 
                    className={selectedFoods[key] ? `border-${food.color} bg-${food.color}` : ""}
                  />
                  <div className="flex-1">
                    <p className={`font-medium ${selectedFoods[key] ? `text-${food.color}` : ""}`}>
                      {food.name}
                    </p>
                    <p className="text-xs text-muted-foreground">{food.description}</p>
                  </div>
                  {selectedFoods[key] && (
                    <Check className={`w-5 h-5 text-${food.color}`} />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Distribution Sliders */}
          {Object.values(selectedFoods).some(v => v) && currentWeight > 0 && (
            <Card className="bg-card border-border" data-testid="distribution-card">
              <CardHeader>
                <CardTitle className="text-lg">Distribuição Energética</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Total: <span className={totalDistribution !== 100 ? "text-destructive" : "text-primary"}>
                    {totalDistribution.toFixed(0)}%
                  </span>
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Energy Bar */}
                <div className="h-6 rounded-full overflow-hidden bg-muted flex">
                  {dietDetails?.items.map((item) => (
                    <div
                      key={item.id}
                      className={`bg-${item.color} flex items-center justify-center text-xs font-bold text-black transition-all`}
                      style={{ width: `${distribution[`${item.id}_pct`]}%` }}
                    >
                      {distribution[`${item.id}_pct`] >= 10 && `${distribution[`${item.id}_pct`].toFixed(0)}%`}
                    </div>
                  ))}
                </div>

                {/* Sliders */}
                {Object.entries(FOOD_OPTIONS).map(([key, food]) => {
                  if (!selectedFoods[key]) return null;
                  return (
                    <div key={key} className="space-y-2">
                      <div className="flex justify-between">
                        <Label className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-sm bg-${food.color}`} />
                          {food.name}
                        </Label>
                        <span className="font-mono text-sm">{distribution[`${key}_pct`].toFixed(0)}%</span>
                      </div>
                      <Slider
                        data-testid={`slider-${key}`}
                        value={[distribution[`${key}_pct`]]}
                        onValueChange={([value]) => adjustDistribution(`${key}_pct`, value)}
                        max={100}
                        step={5}
                        className={`[&_[role=slider]]:bg-${food.color}`}
                      />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Milk Dilution */}
          {selectedFoods.leite && distribution.leite_pct > 0 && currentWeight > 0 && (
            <Card className="bg-card border-border" data-testid="milk-card">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-chart-3" />
                  Diluição do Leite
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Tipo de Leite</Label>
                  <Select value={milkType} onValueChange={setMilkType}>
                    <SelectTrigger data-testid="milk-type-select" className="bg-muted border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(milkTypes).map(([key, { name }]) => (
                        <SelectItem key={key} value={key}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label>Proporção Água (% do leite)</Label>
                    <span className="font-mono text-sm">{waterRatio}%</span>
                  </div>
                  <Slider
                    data-testid="water-ratio-slider"
                    value={[waterRatio]}
                    onValueChange={([value]) => setWaterRatio(value)}
                    min={0}
                    max={300}
                    step={10}
                  />
                  <p className="text-xs text-muted-foreground">
                    0% = puro | 100% = 1:1 | 200% = 1:2
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Results */}
        <div className="lg:col-span-4 space-y-6">
          {/* Volume Card */}
          {currentWeight > 0 && dietDetails && (
            <Card className="bg-card border-border" data-testid="volume-card">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-secondary" />
                  Volume Total
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="volume-gauge">
                  <div 
                    className={`volume-gauge-fill ${volumeStatus}`}
                    style={{ 
                      width: `${Math.min(100, (dietDetails.total_volume / stomachCapacity.max) * 100)}%` 
                    }}
                  />
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Volume calculado:</span>
                  <span className={`font-mono font-bold ${
                    volumeStatus === "danger" ? "text-destructive" : 
                    volumeStatus === "warning" ? "text-yellow-500" : "text-secondary"
                  }`} data-testid="total-volume">
                    {dietDetails.total_volume.toFixed(0)} ml
                  </span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Capacidade (25-50 ml/kg):</span>
                  <span className="font-mono">
                    {stomachCapacity.min.toFixed(0)} - {stomachCapacity.max.toFixed(0)} ml
                  </span>
                </div>

                {volumeStatus === "danger" && (
                  <Alert variant="destructive" className="alert-banner">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Volume Excessivo!</AlertTitle>
                    <AlertDescription>
                      Considere fracionar em múltiplas refeições ou reduzir proporções.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {/* Diet Details */}
          {currentWeight > 0 && dietDetails && dietDetails.items.length > 0 && (
            <Card className="bg-card border-border" data-testid="diet-details-card">
              <CardHeader>
                <CardTitle className="text-lg">Quantidades Necessárias</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {dietDetails.items.map((item) => (
                  <div 
                    key={item.id}
                    className={`p-4 rounded-xl bg-${item.color}/10 border border-${item.color}/30`}
                  >
                    <h4 className={`font-medium text-${item.color} mb-3`}>{item.name}</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-muted-foreground">Energia:</span>
                      <span className="font-mono font-bold">{item.kcal.toFixed(0)} kcal</span>
                      
                      {item.id === "leite" ? (
                        <>
                          <span className="text-muted-foreground">Leite:</span>
                          <span className="font-mono">{item.milk_grams.toFixed(1)} g</span>
                          <span className="text-muted-foreground">Água:</span>
                          <span className="font-mono">{item.water_ml.toFixed(1)} ml</span>
                          <span className="text-muted-foreground">Volume total:</span>
                          <span className="font-mono">{item.volume.toFixed(0)} ml</span>
                          <span className="text-muted-foreground">Densidade:</span>
                          <span className="font-mono">{item.density.toFixed(2)} kcal/ml</span>
                        </>
                      ) : item.grams ? (
                        <>
                          <span className="text-muted-foreground">Quantidade:</span>
                          <span className="font-mono font-bold">{item.grams.toFixed(1)} g</span>
                        </>
                      ) : (
                        <>
                          <span className="text-muted-foreground">Volume:</span>
                          <span className="font-mono">{item.volume.toFixed(0)} ml</span>
                          <span className="text-muted-foreground">Fator escala:</span>
                          <span className="font-mono">{item.scale.toFixed(2)}×</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}

                <Separator />

                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <h4 className="font-medium text-primary mb-2">Resumo da Dieta</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia total:</span>
                    <span className="font-mono font-bold text-primary">{dietDetails.total_kcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Volume total:</span>
                    <span className={`font-mono font-bold ${volumeStatus === "danger" ? "text-destructive" : ""}`}>
                      {dietDetails.total_volume.toFixed(0)} ml
                    </span>
                    <span className="text-muted-foreground">Densidade média:</span>
                    <span className="font-mono">
                      {(dietDetails.total_kcal / dietDetails.total_volume).toFixed(2)} kcal/ml
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Empty State */}
          {(currentWeight <= 0 || !dietDetails || dietDetails.items.length === 0) && (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-medium mb-2">Configure a dieta</h3>
                <p className="text-sm text-muted-foreground">
                  {currentWeight <= 0 
                    ? "Insira o peso do animal para começar"
                    : "Selecione os alimentos desejados"}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
