import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const K_CONSTANT = 49;

const activityFactors = [
  { key: "adulto", label: "Adulto Saudável", value: 1, description: "Animal adulto em condições normais" },
  { key: "manutencao", label: "Manutenção", value: 2, description: "Animal em fase de manutenção" },
  { key: "jovem_doente", label: "Jovem / Doente", value: 3, description: "Filhote ou animal em recuperação" }
];

const milkTypes = [
  { key: "leite_cabra", name: "Leite de Cabra", kcal_per_g: 5.30 },
  { key: "petmilk", name: "PetMilk", kcal_per_g: 5.27 }
];

export default function CalculatorPage() {
  const [mode, setMode] = useState("quick");
  const [animals, setAnimals] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [manualWeight, setManualWeight] = useState("");
  const [activityFactor, setActivityFactor] = useState("adulto");
  const [saving, setSaving] = useState(false);

  const [distribution, setDistribution] = useState({
    sucedaneo_pct: 0,
    papa_pct: 50,
    leite_pct: 30,
    racao_tamandua_pct: 20,
    racao_gato_pct: 0
  });

  const [milkType, setMilkType] = useState("leite_cabra");
  const [waterRatio, setWaterRatio] = useState(100);

  useEffect(() => {
    axios.get(`${API}/animals`).then(res => {
      setAnimals(res.data);
    }).catch(() => {});
  }, []);

  const currentWeight = mode === "quick" ? (parseFloat(manualWeight) || 0) : (selectedAnimal?.weight_kg || 0);
  
  const fa = activityFactors.find(a => a.key === activityFactor)?.value || 1;
  const ned = currentWeight > 0 ? K_CONSTANT * Math.pow(currentWeight, 0.75) * fa : 0;
  const stomachMin = 25 * currentWeight;
  const stomachMax = 50 * currentWeight;

  const dietDetails = useMemo(() => {
    if (ned <= 0) return null;

    let totalVol = 0;
    let totalKcal = 0;
    const items = [];

    if (distribution.sucedaneo_pct > 0) {
      const kcal = ned * (distribution.sucedaneo_pct / 100);
      const scale = kcal / 1079;
      const vol = 700 * scale;
      items.push({ id: "sucedaneo", name: "Sucedâneo", kcal, vol, scale, color: "#f97316" });
      totalVol += vol;
      totalKcal += kcal;
    }

    if (distribution.papa_pct > 0) {
      const kcal = ned * (distribution.papa_pct / 100);
      const scale = kcal / 1409;
      const vol = 1249 * scale;
      items.push({ id: "papa", name: "Papa de Tamanduá", kcal, vol, scale, color: "#22c55e" });
      totalVol += vol;
      totalKcal += kcal;
    }

    if (distribution.leite_pct > 0) {
      const kcal = ned * (distribution.leite_pct / 100);
      const milkInfo = milkTypes.find(m => m.key === milkType);
      const milkGrams = kcal / (milkInfo?.kcal_per_g || 5.30);
      const waterMl = milkGrams * (waterRatio / 100);
      const vol = milkGrams + waterMl;
      items.push({ 
        id: "leite", 
        name: milkInfo?.name || "Leite", 
        kcal, 
        vol, 
        milkGrams, 
        waterMl, 
        density: kcal / vol, 
        color: "#a855f7" 
      });
      totalVol += vol;
      totalKcal += kcal;
    }

    if (distribution.racao_tamandua_pct > 0) {
      const kcal = ned * (distribution.racao_tamandua_pct / 100);
      const grams = kcal / 3.24;
      items.push({ id: "racao_tam", name: "Ração de Tamanduá", kcal, grams, color: "#eab308" });
      totalVol += grams;
      totalKcal += kcal;
    }

    if (distribution.racao_gato_pct > 0) {
      const kcal = ned * (distribution.racao_gato_pct / 100);
      const grams = kcal / 3.73;
      items.push({ id: "racao_gato", name: "Ração de Gato", kcal, grams, color: "#fb923c" });
      totalVol += grams;
      totalKcal += kcal;
    }

    return { items, totalVol, totalKcal };
  }, [ned, distribution, milkType, waterRatio]);

  const volStatus = dietDetails && stomachMax > 0 
    ? (dietDetails.totalVol > stomachMax ? "danger" : dietDetails.totalVol > stomachMax * 0.8 ? "warning" : "safe") 
    : "safe";

  const adjustDistribution = (key, value) => {
    const newDist = { ...distribution, [key]: value };
    const total = Object.values(newDist).reduce((a, b) => a + b, 0);
    
    if (total > 100) {
      const excess = total - 100;
      const otherKeys = Object.keys(newDist).filter(k => k !== key && newDist[k] > 0);
      const otherTotal = otherKeys.reduce((a, k) => a + newDist[k], 0);
      
      if (otherTotal > 0) {
        otherKeys.forEach(k => {
          newDist[k] = Math.max(0, newDist[k] - (newDist[k] / otherTotal) * excess);
        });
      }
    }
    setDistribution(newDist);
  };

  const resetAll = () => {
    setManualWeight("");
    setActivityFactor("adulto");
    setDistribution({ sucedaneo_pct: 0, papa_pct: 50, leite_pct: 30, racao_tamandua_pct: 20, racao_gato_pct: 0 });
    setWaterRatio(100);
  };

  const saveCalculation = async () => {
    if (mode === "quick") {
      toast.info("Cadastre o animal para salvar no histórico");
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
        milk_dilution: { milk_type: milkType, water_ml: dietDetails?.items.find(i => i.id === "leite")?.waterMl || 0 }
      });
      toast.success("Salvo no histórico!");
    } catch {
      toast.error("Erro ao salvar");
    }
    setSaving(false);
  };

  const totalPct = Object.values(distribution).reduce((a, b) => a + b, 0);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Calculator className="w-8 h-8 text-primary" />
            Calculadora
          </h1>
          <p className="text-muted-foreground mt-1">Calcule necessidades e monte a dieta</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetAll} className="gap-2" data-testid="reset-btn">
            <RotateCcw className="w-4 h-4" />Resetar
          </Button>
          {mode === "registered" && (
            <Button className="btn-primary gap-2" onClick={saveCalculation} disabled={saving} data-testid="save-btn">
              <Save className="w-4 h-4" />{saving ? "..." : "Salvar"}
            </Button>
          )}
        </div>
      </div>

      <Tabs value={mode} onValueChange={setMode}>
        <TabsList className="grid w-full grid-cols-2 bg-muted">
          <TabsTrigger value="quick" className="gap-2" data-testid="tab-quick">
            <Calculator className="w-4 h-4" />Cálculo Rápido
          </TabsTrigger>
          <TabsTrigger value="registered" className="gap-2" data-testid="tab-registered">
            <PawPrint className="w-4 h-4" />Animal Cadastrado
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Weight & Activity */}
        <div className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Scale className="w-5 h-5 text-primary" />
                {mode === "quick" ? "Peso do Animal" : "Selecionar Animal"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {mode === "quick" ? (
                <div className="space-y-2">
                  <Label>Peso (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0.1"
                    placeholder="Ex: 25.5"
                    value={manualWeight}
                    onChange={(e) => setManualWeight(e.target.value)}
                    className="bg-muted font-mono text-lg"
                    data-testid="weight-input"
                  />
                </div>
              ) : (
                <Select value={selectedAnimal?.id || ""} onValueChange={(v) => setSelectedAnimal(animals.find(a => a.id === v))}>
                  <SelectTrigger className="bg-muted" data-testid="animal-select">
                    <SelectValue placeholder="Selecione um animal" />
                  </SelectTrigger>
                  <SelectContent>
                    {animals.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.name} - {a.weight_kg}kg</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {currentWeight > 0 && (
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <p className="text-sm text-muted-foreground">Peso atual:</p>
                  <p className="text-2xl font-mono font-bold text-primary">{currentWeight} kg</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">Fator de Atividade</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {activityFactors.map((a) => (
                <div
                  key={a.key}
                  onClick={() => setActivityFactor(a.key)}
                  className={`p-3 rounded-xl cursor-pointer transition-all ${activityFactor === a.key ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent hover:border-muted"}`}
                  data-testid={`activity-${a.key}`}
                >
                  <div className="flex justify-between">
                    <span className="font-medium">{a.label}</span>
                    <span className="font-mono font-bold text-primary">FA = {a.value}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{a.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {currentWeight > 0 && (
            <Card className="bg-card border-border glow-orange">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" />
                  Necessidade Diária
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center py-4">
                <p className="text-5xl font-mono font-bold text-primary" data-testid="ned-value">{ned.toFixed(0)}</p>
                <p className="text-muted-foreground mt-2">kcal/dia</p>
                <Separator className="my-4" />
                <p className="text-sm font-mono text-muted-foreground">49 × {currentWeight}^0.75 × {fa}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Column 2: Distribution */}
        <div className="space-y-6">
          {currentWeight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Distribuição Energética</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Total: <span className={totalPct !== 100 ? "text-destructive" : "text-primary"}>{totalPct.toFixed(0)}%</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#f97316" }} />
                      Sucedâneo
                    </Label>
                    <span className="font-mono text-sm">{distribution.sucedaneo_pct.toFixed(0)}%</span>
                  </div>
                  <Slider value={[distribution.sucedaneo_pct]} onValueChange={([v]) => adjustDistribution("sucedaneo_pct", v)} max={100} step={5} data-testid="slider-sucedaneo" />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#22c55e" }} />
                      Papa de Tamanduá
                    </Label>
                    <span className="font-mono text-sm">{distribution.papa_pct.toFixed(0)}%</span>
                  </div>
                  <Slider value={[distribution.papa_pct]} onValueChange={([v]) => adjustDistribution("papa_pct", v)} max={100} step={5} data-testid="slider-papa" />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#a855f7" }} />
                      Leite Diluído
                    </Label>
                    <span className="font-mono text-sm">{distribution.leite_pct.toFixed(0)}%</span>
                  </div>
                  <Slider value={[distribution.leite_pct]} onValueChange={([v]) => adjustDistribution("leite_pct", v)} max={100} step={5} data-testid="slider-leite" />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#eab308" }} />
                      Ração de Tamanduá
                    </Label>
                    <span className="font-mono text-sm">{distribution.racao_tamandua_pct.toFixed(0)}%</span>
                  </div>
                  <Slider value={[distribution.racao_tamandua_pct]} onValueChange={([v]) => adjustDistribution("racao_tamandua_pct", v)} max={100} step={5} data-testid="slider-racao-tam" />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#fb923c" }} />
                      Ração de Gato
                    </Label>
                    <span className="font-mono text-sm">{distribution.racao_gato_pct.toFixed(0)}%</span>
                  </div>
                  <Slider value={[distribution.racao_gato_pct]} onValueChange={([v]) => adjustDistribution("racao_gato_pct", v)} max={100} step={5} data-testid="slider-racao-gato" />
                </div>
              </CardContent>
            </Card>
          )}

          {distribution.leite_pct > 0 && currentWeight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Droplets className="w-5 h-5" style={{ color: "#a855f7" }} />
                  Diluição do Leite
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Tipo de Leite</Label>
                  <Select value={milkType} onValueChange={setMilkType}>
                    <SelectTrigger className="bg-muted">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {milkTypes.map((m) => (
                        <SelectItem key={m.key} value={m.key}>{m.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label>Água (% do leite)</Label>
                    <span className="font-mono text-sm">{waterRatio}%</span>
                  </div>
                  <Slider value={[waterRatio]} onValueChange={([v]) => setWaterRatio(v)} min={0} max={300} step={10} />
                  <p className="text-xs text-muted-foreground">0%=puro | 100%=1:1 | 200%=1:2</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Column 3: Results */}
        <div className="space-y-6">
          {currentWeight > 0 && dietDetails && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-secondary" />
                  Volume Total
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="volume-gauge">
                  <div className={`volume-gauge-fill ${volStatus}`} style={{ width: `${Math.min(100, (dietDetails.totalVol / stomachMax) * 100)}%` }} />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Calculado:</span>
                  <span className={`font-mono font-bold ${volStatus === "danger" ? "text-destructive" : volStatus === "warning" ? "text-yellow-500" : "text-secondary"}`} data-testid="total-volume">
                    {dietDetails.totalVol.toFixed(0)} ml
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Capacidade:</span>
                  <span className="font-mono">{stomachMin.toFixed(0)} - {stomachMax.toFixed(0)} ml</span>
                </div>
                {volStatus === "danger" && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Volume Excessivo!</AlertTitle>
                    <AlertDescription>Fracione em múltiplas refeições.</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {currentWeight > 0 && dietDetails && dietDetails.items.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Quantidades Necessárias</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {dietDetails.items.map((item) => (
                  <div key={item.id} className="p-4 rounded-xl" style={{ backgroundColor: `${item.color}15`, border: `1px solid ${item.color}50` }}>
                    <h4 className="font-medium mb-2" style={{ color: item.color }}>{item.name}</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-muted-foreground">Energia:</span>
                      <span className="font-mono font-bold">{item.kcal.toFixed(0)} kcal</span>
                      {item.grams !== undefined && (
                        <>
                          <span className="text-muted-foreground">Quantidade:</span>
                          <span className="font-mono font-bold">{item.grams.toFixed(1)} g</span>
                        </>
                      )}
                      {item.scale !== undefined && (
                        <>
                          <span className="text-muted-foreground">Volume:</span>
                          <span className="font-mono">{item.vol.toFixed(0)} ml</span>
                          <span className="text-muted-foreground">Escala:</span>
                          <span className="font-mono">{item.scale.toFixed(2)}×</span>
                        </>
                      )}
                      {item.milkGrams !== undefined && (
                        <>
                          <span className="text-muted-foreground">Leite:</span>
                          <span className="font-mono">{item.milkGrams.toFixed(1)} g</span>
                          <span className="text-muted-foreground">Água:</span>
                          <span className="font-mono">{item.waterMl.toFixed(1)} ml</span>
                          <span className="text-muted-foreground">Volume:</span>
                          <span className="font-mono">{item.vol.toFixed(0)} ml</span>
                          <span className="text-muted-foreground">Densidade:</span>
                          <span className="font-mono">{item.density.toFixed(2)} kcal/ml</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                <Separator />
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <h4 className="font-medium text-primary mb-2">Resumo</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span>
                    <span className="font-mono font-bold text-primary">{dietDetails.totalKcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Volume:</span>
                    <span className={`font-mono font-bold ${volStatus === "danger" ? "text-destructive" : ""}`}>{dietDetails.totalVol.toFixed(0)} ml</span>
                    <span className="text-muted-foreground">Densidade:</span>
                    <span className="font-mono">{(dietDetails.totalKcal / dietDetails.totalVol).toFixed(2)} kcal/ml</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {(currentWeight <= 0 || !dietDetails || dietDetails.items.length === 0) && (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-medium mb-2">Configure a dieta</h3>
                <p className="text-sm text-muted-foreground">
                  {currentWeight <= 0 ? "Insira o peso para começar" : "Ajuste a distribuição energética"}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
