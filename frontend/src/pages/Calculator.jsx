import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const K_CONSTANT = 49;

export default function CalculatorPage() {
  const [animals, setAnimals] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [activityFactor, setActivityFactor] = useState("adulto");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Energy distribution (must sum to 100%)
  const [distribution, setDistribution] = useState({
    sucedaneo_pct: 0,
    papa_pct: 50,
    leite_pct: 30,
    racao_tamandua_pct: 20,
    racao_gato_pct: 0
  });

  // Milk dilution settings
  const [milkType, setMilkType] = useState("leite_cabra");
  const [waterRatio, setWaterRatio] = useState(100); // % of milk weight as water

  const activityFactors = {
    adulto: { value: 1, label: "Adulto Saudável" },
    manutencao: { value: 2, label: "Manutenção" },
    jovem_doente: { value: 3, label: "Jovem / Doente" }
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
        if (response.data.length > 0) {
          setSelectedAnimal(response.data[0]);
        }
      } catch (error) {
        toast.error("Erro ao carregar animais");
      } finally {
        setLoading(false);
      }
    };
    fetchAnimals();
  }, []);

  // Calculate NED
  const ned = useMemo(() => {
    if (!selectedAnimal) return 0;
    const fa = activityFactors[activityFactor].value;
    return K_CONSTANT * Math.pow(selectedAnimal.weight_kg, 0.75) * fa;
  }, [selectedAnimal, activityFactor]);

  // Calculate stomach capacity
  const stomachCapacity = useMemo(() => {
    if (!selectedAnimal) return { min: 0, max: 0 };
    return {
      min: 25 * selectedAnimal.weight_kg,
      max: 50 * selectedAnimal.weight_kg
    };
  }, [selectedAnimal]);

  // Calculate diet details
  const dietDetails = useMemo(() => {
    if (!selectedAnimal || ned === 0) return null;

    const details = {
      sucedaneo: null,
      papa: null,
      leite: null,
      racao_tamandua: null,
      racao_gato: null,
      total_volume: 0,
      total_kcal: 0
    };

    // Sucedâneo (1079 kcal, ~700ml)
    if (distribution.sucedaneo_pct > 0) {
      const targetKcal = ned * (distribution.sucedaneo_pct / 100);
      const scaleFactor = targetKcal / 1079;
      details.sucedaneo = {
        kcal: targetKcal,
        volume: 700 * scaleFactor,
        scale: scaleFactor
      };
      details.total_volume += details.sucedaneo.volume;
      details.total_kcal += targetKcal;
    }

    // Papa (1409 kcal, ~1249ml)
    if (distribution.papa_pct > 0) {
      const targetKcal = ned * (distribution.papa_pct / 100);
      const scaleFactor = targetKcal / 1409;
      details.papa = {
        kcal: targetKcal,
        volume: 1249 * scaleFactor,
        scale: scaleFactor
      };
      details.total_volume += details.papa.volume;
      details.total_kcal += targetKcal;
    }

    // Leite diluído
    if (distribution.leite_pct > 0) {
      const targetKcal = ned * (distribution.leite_pct / 100);
      const milkInfo = milkTypes[milkType];
      const milkGrams = targetKcal / milkInfo.kcal_per_g;
      const waterMl = milkGrams * (waterRatio / 100);
      const totalVolume = milkGrams + waterMl;
      const density = targetKcal / totalVolume;

      details.leite = {
        kcal: targetKcal,
        milk_grams: milkGrams,
        water_ml: waterMl,
        volume: totalVolume,
        density: density,
        milk_type: milkInfo.name
      };
      details.total_volume += totalVolume;
      details.total_kcal += targetKcal;
    }

    // Ração de tamanduá (3.24 kcal/g)
    if (distribution.racao_tamandua_pct > 0) {
      const targetKcal = ned * (distribution.racao_tamandua_pct / 100);
      const grams = targetKcal / 3.24;
      details.racao_tamandua = {
        kcal: targetKcal,
        grams: grams,
        volume: grams // Approximate ml = grams for dry food
      };
      details.total_volume += grams;
      details.total_kcal += targetKcal;
    }

    // Ração de gato (3.73 kcal/g)
    if (distribution.racao_gato_pct > 0) {
      const targetKcal = ned * (distribution.racao_gato_pct / 100);
      const grams = targetKcal / 3.73;
      details.racao_gato = {
        kcal: targetKcal,
        grams: grams,
        volume: grams
      };
      details.total_volume += grams;
      details.total_kcal += targetKcal;
    }

    return details;
  }, [selectedAnimal, ned, distribution, milkType, waterRatio]);

  // Volume status
  const volumeStatus = useMemo(() => {
    if (!dietDetails || !stomachCapacity.max) return "safe";
    const percentage = (dietDetails.total_volume / stomachCapacity.max) * 100;
    if (percentage > 100) return "danger";
    if (percentage > 80) return "warning";
    return "safe";
  }, [dietDetails, stomachCapacity]);

  // Adjust distribution to sum to 100%
  const adjustDistribution = (key, value) => {
    const newDistribution = { ...distribution, [key]: value };
    const total = Object.values(newDistribution).reduce((a, b) => a + b, 0);
    
    if (total > 100) {
      // Reduce other values proportionally
      const excess = total - 100;
      const otherKeys = Object.keys(newDistribution).filter(k => k !== key && newDistribution[k] > 0);
      const otherTotal = otherKeys.reduce((a, k) => a + newDistribution[k], 0);
      
      otherKeys.forEach(k => {
        const reduction = (newDistribution[k] / otherTotal) * excess;
        newDistribution[k] = Math.max(0, newDistribution[k] - reduction);
      });
    }
    
    setDistribution(newDistribution);
  };

  const resetDistribution = () => {
    setDistribution({
      sucedaneo_pct: 0,
      papa_pct: 50,
      leite_pct: 30,
      racao_tamandua_pct: 20,
      racao_gato_pct: 0
    });
  };

  const saveCalculation = async () => {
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
          water_ml: dietDetails?.leite ? dietDetails.leite.water_ml : 0
        }
      });
      toast.success("Cálculo salvo no histórico!");
    } catch (error) {
      toast.error("Erro ao salvar cálculo");
    } finally {
      setSaving(false);
    }
  };

  const totalDistribution = Object.values(distribution).reduce((a, b) => a + b, 0);

  if (loading) {
    return (
      <div className="p-6 md:p-8 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Calculator className="w-12 h-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (animals.length === 0) {
    return (
      <div className="p-6 md:p-8">
        <Card className="bg-card border-border">
          <CardContent className="p-12 text-center">
            <Calculator className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum animal cadastrado</h3>
            <p className="text-muted-foreground">
              Cadastre um animal primeiro para realizar cálculos.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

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
            Calcule a necessidade energética diária
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={resetDistribution}
            className="gap-2"
            data-testid="reset-distribution-btn"
          >
            <RotateCcw className="w-4 h-4" />
            Resetar
          </Button>
          <Button 
            className="btn-primary gap-2" 
            onClick={saveCalculation}
            disabled={saving || !selectedAnimal}
            data-testid="save-calculation-btn"
          >
            <Save className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Animal Selection & NED */}
        <div className="space-y-6">
          {/* Animal Selection */}
          <Card className="bg-card border-border" data-testid="animal-selection-card">
            <CardHeader>
              <CardTitle className="text-lg">Animal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Selecionar Animal</Label>
                <Select
                  value={selectedAnimal?.id}
                  onValueChange={(value) => {
                    const animal = animals.find(a => a.id === value);
                    setSelectedAnimal(animal);
                  }}
                >
                  <SelectTrigger data-testid="animal-select" className="bg-muted border-border">
                    <SelectValue placeholder="Selecione um animal" />
                  </SelectTrigger>
                  <SelectContent>
                    {animals.map((animal) => (
                      <SelectItem key={animal.id} value={animal.id}>
                        {animal.name} ({animal.identifier}) - {animal.weight_kg}kg
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedAnimal && (
                <div className="p-4 rounded-xl bg-muted/50 space-y-2">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">Peso:</span>
                    <span className="font-mono font-bold">{selectedAnimal.weight_kg} kg</span>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Fator de Atividade</Label>
                <Select
                  value={activityFactor}
                  onValueChange={setActivityFactor}
                >
                  <SelectTrigger data-testid="activity-factor-select" className="bg-muted border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(activityFactors).map(([key, { label, value }]) => (
                      <SelectItem key={key} value={key}>
                        {label} (FA = {value})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* NED Result */}
          <Card className="bg-card border-border glow-orange" data-testid="ned-result-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                Necessidade Energética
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
                NED = 49 × {selectedAnimal?.weight_kg || 0}<sup>0.75</sup> × {activityFactors[activityFactor].value}
              </div>
            </CardContent>
          </Card>

          {/* Volume Alert */}
          <Card className="bg-card border-border" data-testid="volume-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Droplets className="w-5 h-5 text-secondary" />
                Volume Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="volume-gauge">
                  <div 
                    className={`volume-gauge-fill ${volumeStatus}`}
                    style={{ 
                      width: `${Math.min(100, (dietDetails?.total_volume || 0) / stomachCapacity.max * 100)}%` 
                    }}
                  />
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Calculado:</span>
                  <span className={`font-mono font-bold ${
                    volumeStatus === "danger" ? "text-destructive" : 
                    volumeStatus === "warning" ? "text-yellow-500" : "text-secondary"
                  }`} data-testid="total-volume-value">
                    {dietDetails?.total_volume.toFixed(0) || 0} ml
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
                      Considere fracionar a dieta em múltiplas refeições.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Middle Column - Energy Distribution */}
        <div className="space-y-6">
          <Card className="bg-card border-border" data-testid="distribution-card">
            <CardHeader>
              <CardTitle className="text-lg">Distribuição Energética</CardTitle>
              <p className="text-sm text-muted-foreground">
                Total: <span className={totalDistribution > 100 ? "text-destructive" : "text-primary"}>
                  {totalDistribution.toFixed(0)}%
                </span>
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Energy Bar Visualization */}
              <div className="energy-bar">
                {distribution.sucedaneo_pct > 0 && (
                  <div 
                    className="energy-segment bg-chart-1" 
                    style={{ width: `${distribution.sucedaneo_pct}%` }}
                  >
                    {distribution.sucedaneo_pct >= 10 && `${distribution.sucedaneo_pct.toFixed(0)}%`}
                  </div>
                )}
                {distribution.papa_pct > 0 && (
                  <div 
                    className="energy-segment bg-chart-2" 
                    style={{ width: `${distribution.papa_pct}%` }}
                  >
                    {distribution.papa_pct >= 10 && `${distribution.papa_pct.toFixed(0)}%`}
                  </div>
                )}
                {distribution.leite_pct > 0 && (
                  <div 
                    className="energy-segment bg-chart-3" 
                    style={{ width: `${distribution.leite_pct}%` }}
                  >
                    {distribution.leite_pct >= 10 && `${distribution.leite_pct.toFixed(0)}%`}
                  </div>
                )}
                {distribution.racao_tamandua_pct > 0 && (
                  <div 
                    className="energy-segment bg-chart-4" 
                    style={{ width: `${distribution.racao_tamandua_pct}%` }}
                  >
                    {distribution.racao_tamandua_pct >= 10 && `${distribution.racao_tamandua_pct.toFixed(0)}%`}
                  </div>
                )}
                {distribution.racao_gato_pct > 0 && (
                  <div 
                    className="energy-segment bg-chart-5" 
                    style={{ width: `${distribution.racao_gato_pct}%` }}
                  >
                    {distribution.racao_gato_pct >= 10 && `${distribution.racao_gato_pct.toFixed(0)}%`}
                  </div>
                )}
              </div>

              {/* Sliders */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm bg-chart-1" />
                      Sucedâneo
                    </Label>
                    <span className="font-mono text-sm">{distribution.sucedaneo_pct.toFixed(0)}%</span>
                  </div>
                  <Slider
                    data-testid="slider-sucedaneo"
                    value={[distribution.sucedaneo_pct]}
                    onValueChange={([value]) => adjustDistribution("sucedaneo_pct", value)}
                    max={100}
                    step={5}
                    className="[&_[role=slider]]:bg-chart-1"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm bg-chart-2" />
                      Papa de Tamanduá
                    </Label>
                    <span className="font-mono text-sm">{distribution.papa_pct.toFixed(0)}%</span>
                  </div>
                  <Slider
                    data-testid="slider-papa"
                    value={[distribution.papa_pct]}
                    onValueChange={([value]) => adjustDistribution("papa_pct", value)}
                    max={100}
                    step={5}
                    className="[&_[role=slider]]:bg-chart-2"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm bg-chart-3" />
                      Leite Diluído
                    </Label>
                    <span className="font-mono text-sm">{distribution.leite_pct.toFixed(0)}%</span>
                  </div>
                  <Slider
                    data-testid="slider-leite"
                    value={[distribution.leite_pct]}
                    onValueChange={([value]) => adjustDistribution("leite_pct", value)}
                    max={100}
                    step={5}
                    className="[&_[role=slider]]:bg-chart-3"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm bg-chart-4" />
                      Ração de Tamanduá
                    </Label>
                    <span className="font-mono text-sm">{distribution.racao_tamandua_pct.toFixed(0)}%</span>
                  </div>
                  <Slider
                    data-testid="slider-racao-tamandua"
                    value={[distribution.racao_tamandua_pct]}
                    onValueChange={([value]) => adjustDistribution("racao_tamandua_pct", value)}
                    max={100}
                    step={5}
                    className="[&_[role=slider]]:bg-chart-4"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm bg-chart-5" />
                      Ração de Gato
                    </Label>
                    <span className="font-mono text-sm">{distribution.racao_gato_pct.toFixed(0)}%</span>
                  </div>
                  <Slider
                    data-testid="slider-racao-gato"
                    value={[distribution.racao_gato_pct]}
                    onValueChange={([value]) => adjustDistribution("racao_gato_pct", value)}
                    max={100}
                    step={5}
                    className="[&_[role=slider]]:bg-chart-5"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Milk Dilution */}
          {distribution.leite_pct > 0 && (
            <Card className="bg-card border-border" data-testid="milk-dilution-card">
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
                    0% = leite puro | 100% = 1:1 | 200% = 1:2
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Diet Details */}
        <div className="space-y-6">
          <Card className="bg-card border-border" data-testid="diet-details-card">
            <CardHeader>
              <CardTitle className="text-lg">Detalhes da Dieta</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {dietDetails?.sucedaneo && (
                <div className="p-4 rounded-xl bg-chart-1/10 border border-chart-1/30">
                  <h4 className="font-medium text-chart-1 mb-2">Sucedâneo</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span>
                    <span className="font-mono">{dietDetails.sucedaneo.kcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Volume:</span>
                    <span className="font-mono">{dietDetails.sucedaneo.volume.toFixed(0)} ml</span>
                    <span className="text-muted-foreground">Fator escala:</span>
                    <span className="font-mono">{dietDetails.sucedaneo.scale.toFixed(2)}×</span>
                  </div>
                </div>
              )}

              {dietDetails?.papa && (
                <div className="p-4 rounded-xl bg-chart-2/10 border border-chart-2/30">
                  <h4 className="font-medium text-chart-2 mb-2">Papa de Tamanduá</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span>
                    <span className="font-mono">{dietDetails.papa.kcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Volume:</span>
                    <span className="font-mono">{dietDetails.papa.volume.toFixed(0)} ml</span>
                    <span className="text-muted-foreground">Fator escala:</span>
                    <span className="font-mono">{dietDetails.papa.scale.toFixed(2)}×</span>
                  </div>
                </div>
              )}

              {dietDetails?.leite && (
                <div className="p-4 rounded-xl bg-chart-3/10 border border-chart-3/30">
                  <h4 className="font-medium text-chart-3 mb-2">{dietDetails.leite.milk_type}</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span>
                    <span className="font-mono">{dietDetails.leite.kcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Leite:</span>
                    <span className="font-mono">{dietDetails.leite.milk_grams.toFixed(1)} g</span>
                    <span className="text-muted-foreground">Água:</span>
                    <span className="font-mono">{dietDetails.leite.water_ml.toFixed(1)} ml</span>
                    <span className="text-muted-foreground">Volume total:</span>
                    <span className="font-mono">{dietDetails.leite.volume.toFixed(0)} ml</span>
                    <span className="text-muted-foreground">Densidade:</span>
                    <span className="font-mono">{dietDetails.leite.density.toFixed(2)} kcal/ml</span>
                  </div>
                </div>
              )}

              {dietDetails?.racao_tamandua && (
                <div className="p-4 rounded-xl bg-chart-4/10 border border-chart-4/30">
                  <h4 className="font-medium text-chart-4 mb-2">Ração de Tamanduá</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span>
                    <span className="font-mono">{dietDetails.racao_tamandua.kcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Quantidade:</span>
                    <span className="font-mono">{dietDetails.racao_tamandua.grams.toFixed(1)} g</span>
                  </div>
                </div>
              )}

              {dietDetails?.racao_gato && (
                <div className="p-4 rounded-xl bg-chart-5/10 border border-chart-5/30">
                  <h4 className="font-medium text-chart-5 mb-2">Ração de Gato</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span>
                    <span className="font-mono">{dietDetails.racao_gato.kcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Quantidade:</span>
                    <span className="font-mono">{dietDetails.racao_gato.grams.toFixed(1)} g</span>
                  </div>
                </div>
              )}

              <Separator />

              <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                <h4 className="font-medium text-primary mb-2">Total da Dieta</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-muted-foreground">Energia total:</span>
                  <span className="font-mono font-bold">{dietDetails?.total_kcal.toFixed(0) || 0} kcal</span>
                  <span className="text-muted-foreground">Volume total:</span>
                  <span className={`font-mono font-bold ${
                    volumeStatus === "danger" ? "text-destructive" : ""
                  }`}>
                    {dietDetails?.total_volume.toFixed(0) || 0} ml
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
