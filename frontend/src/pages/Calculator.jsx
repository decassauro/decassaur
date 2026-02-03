import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const K = 49;

function CalculatorPage() {
  const [mode, setMode] = useState("quick");
  const [animals, setAnimals] = useState([]);
  const [animalId, setAnimalId] = useState("");
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState("adulto");
  const [foods, setFoods] = useState({
    sucedaneo: false,
    papa: true,
    leite: true,
    racao_tam: true,
    racao_gato: false
  });
  const [pcts, setPcts] = useState({
    sucedaneo: 0,
    papa: 50,
    leite: 30,
    racao_tam: 20,
    racao_gato: 0
  });
  const [milkType, setMilkType] = useState("cabra");
  const [waterPct, setWaterPct] = useState(100);
  const [saving, setSaving] = useState(false);

  useEffect(function loadAnimals() {
    axios.get(API + "/animals").then(function(r) {
      setAnimals(r.data);
    }).catch(function() {});
  }, []);

  const selectedAnimal = animals.find(function(a) { return a.id === animalId; });
  const currentWeight = mode === "quick" ? (parseFloat(weight) || 0) : (selectedAnimal ? selectedAnimal.weight_kg : 0);
  const fa = activity === "adulto" ? 1 : activity === "manutencao" ? 2 : 3;
  const ned = currentWeight > 0 ? K * Math.pow(currentWeight, 0.75) * fa : 0;
  const stomachMin = 25 * currentWeight;
  const stomachMax = 50 * currentWeight;

  function toggleFood(id) {
    const newFoods = Object.assign({}, foods);
    newFoods[id] = !newFoods[id];
    setFoods(newFoods);
    
    const activeKeys = Object.keys(newFoods).filter(function(k) { return newFoods[k]; });
    if (activeKeys.length > 0) {
      const share = Math.floor(100 / activeKeys.length);
      const newPcts = { sucedaneo: 0, papa: 0, leite: 0, racao_tam: 0, racao_gato: 0 };
      activeKeys.forEach(function(k, i) {
        newPcts[k] = i === 0 ? (100 - share * (activeKeys.length - 1)) : share;
      });
      setPcts(newPcts);
    }
  }

  function changePct(id, val) {
    const newPcts = Object.assign({}, pcts);
    newPcts[id] = val;
    
    const activeKeys = Object.keys(foods).filter(function(k) { return foods[k]; });
    const total = activeKeys.reduce(function(s, k) { return s + newPcts[k]; }, 0);
    
    if (total > 100) {
      const excess = total - 100;
      const others = activeKeys.filter(function(k) { return k !== id && newPcts[k] > 0; });
      const otherSum = others.reduce(function(s, k) { return s + newPcts[k]; }, 0);
      if (otherSum > 0) {
        others.forEach(function(k) {
          newPcts[k] = Math.max(0, newPcts[k] - (newPcts[k] / otherSum) * excess);
        });
      }
    }
    setPcts(newPcts);
  }

  function calcDiet() {
    if (ned <= 0) return null;
    
    const items = [];
    let totalVol = 0;
    let totalKcal = 0;
    
    if (foods.sucedaneo && pcts.sucedaneo > 0) {
      const kcal = ned * pcts.sucedaneo / 100;
      const scale = kcal / 1079;
      const vol = 700 * scale;
      items.push({ id: "sucedaneo", name: "Sucedâneo", kcal: kcal, vol: vol, scale: scale, color: "#f97316" });
      totalVol += vol;
      totalKcal += kcal;
    }
    
    if (foods.papa && pcts.papa > 0) {
      const kcal = ned * pcts.papa / 100;
      const scale = kcal / 1409;
      const vol = 1249 * scale;
      items.push({ id: "papa", name: "Papa de Tamanduá", kcal: kcal, vol: vol, scale: scale, color: "#22c55e" });
      totalVol += vol;
      totalKcal += kcal;
    }
    
    if (foods.leite && pcts.leite > 0) {
      const kcal = ned * pcts.leite / 100;
      const kcalG = milkType === "cabra" ? 5.30 : 5.27;
      const grams = kcal / kcalG;
      const water = grams * waterPct / 100;
      const vol = grams + water;
      items.push({ id: "leite", name: milkType === "cabra" ? "Leite de Cabra" : "PetMilk", kcal: kcal, vol: vol, grams: grams, water: water, density: kcal / vol, color: "#a855f7" });
      totalVol += vol;
      totalKcal += kcal;
    }
    
    if (foods.racao_tam && pcts.racao_tam > 0) {
      const kcal = ned * pcts.racao_tam / 100;
      const grams = kcal / 3.24;
      items.push({ id: "racao_tam", name: "Ração de Tamanduá", kcal: kcal, grams: grams, color: "#eab308" });
      totalVol += grams;
      totalKcal += kcal;
    }
    
    if (foods.racao_gato && pcts.racao_gato > 0) {
      const kcal = ned * pcts.racao_gato / 100;
      const grams = kcal / 3.73;
      items.push({ id: "racao_gato", name: "Ração de Gato", kcal: kcal, grams: grams, color: "#f97316" });
      totalVol += grams;
      totalKcal += kcal;
    }
    
    return { items: items, totalVol: totalVol, totalKcal: totalKcal };
  }

  const diet = calcDiet();
  const volStatus = diet && stomachMax > 0 ? (diet.totalVol > stomachMax ? "danger" : diet.totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";
  const activeKeys = Object.keys(foods).filter(function(k) { return foods[k]; });
  const totalPct = activeKeys.reduce(function(s, k) { return s + pcts[k]; }, 0);

  function saveCalc() {
    if (mode === "quick") {
      toast.info("Cadastre o animal para salvar no histórico");
      return;
    }
    if (!selectedAnimal) {
      toast.error("Selecione um animal");
      return;
    }
    setSaving(true);
    axios.post(API + "/calculate/full-diet", {
      animal_id: selectedAnimal.id,
      weight_kg: selectedAnimal.weight_kg,
      activity_factor: activity,
      energy_distribution: {
        sucedaneo_pct: pcts.sucedaneo,
        papa_pct: pcts.papa,
        leite_pct: pcts.leite,
        racao_tamandua_pct: pcts.racao_tam,
        racao_gato_pct: pcts.racao_gato
      }
    }).then(function() {
      toast.success("Salvo!");
    }).catch(function() {
      toast.error("Erro");
    }).finally(function() {
      setSaving(false);
    });
  }

  function resetAll() {
    setWeight("");
    setActivity("adulto");
    setFoods({ sucedaneo: false, papa: true, leite: true, racao_tam: true, racao_gato: false });
    setPcts({ sucedaneo: 0, papa: 50, leite: 30, racao_tam: 20, racao_gato: 0 });
    setWaterPct(100);
  }

  const foodList = [
    { id: "sucedaneo", name: "Sucedâneo", desc: "Fórmula láctea (1079 kcal)", color: "#f97316" },
    { id: "papa", name: "Papa de Tamanduá", desc: "Dieta completa (1409 kcal)", color: "#22c55e" },
    { id: "leite", name: "Leite Diluído", desc: "Cabra ou PetMilk", color: "#a855f7" },
    { id: "racao_tam", name: "Ração de Tamanduá", desc: "324 kcal/100g", color: "#eab308" },
    { id: "racao_gato", name: "Ração de Gato", desc: "373 kcal/100g", color: "#fb923c" }
  ];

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
          <Button variant="outline" onClick={resetAll} className="gap-2">
            <RotateCcw className="w-4 h-4" />Resetar
          </Button>
          {mode === "registered" && (
            <Button className="btn-primary gap-2" onClick={saveCalc} disabled={saving}>
              <Save className="w-4 h-4" />{saving ? "..." : "Salvar"}
            </Button>
          )}
        </div>
      </div>

      <Tabs value={mode} onValueChange={setMode}>
        <TabsList className="grid w-full grid-cols-2 bg-muted">
          <TabsTrigger value="quick" className="gap-2">
            <Calculator className="w-4 h-4" />Cálculo Rápido
          </TabsTrigger>
          <TabsTrigger value="registered" className="gap-2">
            <PawPrint className="w-4 h-4" />Animal Cadastrado
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                    value={weight}
                    onChange={function(e) { setWeight(e.target.value); }}
                    className="bg-muted font-mono text-lg"
                    data-testid="weight-input"
                  />
                </div>
              ) : (
                <Select value={animalId} onValueChange={setAnimalId}>
                  <SelectTrigger className="bg-muted">
                    <SelectValue placeholder="Selecione um animal" />
                  </SelectTrigger>
                  <SelectContent>
                    {animals.map(function(a) {
                      return <SelectItem key={a.id} value={a.id}>{a.name} - {a.weight_kg}kg</SelectItem>;
                    })}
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
              {[
                { key: "adulto", label: "Adulto Saudável", val: 1 },
                { key: "manutencao", label: "Manutenção", val: 2 },
                { key: "jovem_doente", label: "Jovem / Doente", val: 3 }
              ].map(function(a) {
                return (
                  <div
                    key={a.key}
                    onClick={function() { setActivity(a.key); }}
                    className={"p-3 rounded-xl cursor-pointer transition-all " + (activity === a.key ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent hover:border-muted")}
                    data-testid={"activity-" + a.key}
                  >
                    <div className="flex justify-between">
                      <span className="font-medium">{a.label}</span>
                      <span className="font-mono font-bold text-primary">FA = {a.val}</span>
                    </div>
                  </div>
                );
              })}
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
                <p className="text-5xl font-mono font-bold text-primary" data-testid="ned-value">
                  {ned.toFixed(0)}
                </p>
                <p className="text-muted-foreground mt-2">kcal/dia</p>
                <Separator className="my-4" />
                <p className="text-sm font-mono text-muted-foreground">
                  49 × {currentWeight}^0.75 × {fa}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">Selecione os Alimentos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {foodList.map(function(f) {
                return (
                  <div
                    key={f.id}
                    onClick={function() { toggleFood(f.id); }}
                    className="p-3 rounded-xl cursor-pointer flex items-center gap-3 transition-all"
                    style={{
                      backgroundColor: foods[f.id] ? f.color + "15" : "rgba(255,255,255,0.03)",
                      border: foods[f.id] ? "2px solid " + f.color + "50" : "2px solid transparent"
                    }}
                    data-testid={"food-" + f.id}
                  >
                    <Checkbox checked={foods[f.id]} className="pointer-events-none" />
                    <div className="flex-1">
                      <p className="font-medium" style={{ color: foods[f.id] ? f.color : "inherit" }}>{f.name}</p>
                      <p className="text-xs text-muted-foreground">{f.desc}</p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {activeKeys.length > 0 && currentWeight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Distribuição</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Total: <span className={totalPct !== 100 ? "text-destructive" : "text-primary"}>{totalPct.toFixed(0)}%</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-6 rounded-full overflow-hidden bg-muted flex">
                  {foodList.filter(function(f) { return foods[f.id] && pcts[f.id] > 0; }).map(function(f) {
                    return (
                      <div
                        key={f.id}
                        style={{ width: pcts[f.id] + "%", backgroundColor: f.color }}
                        className="flex items-center justify-center text-xs font-bold text-black"
                      >
                        {pcts[f.id] >= 10 ? pcts[f.id].toFixed(0) + "%" : ""}
                      </div>
                    );
                  })}
                </div>
                {foodList.filter(function(f) { return foods[f.id]; }).map(function(f) {
                  return (
                    <div key={f.id} className="space-y-2">
                      <div className="flex justify-between">
                        <Label className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: f.color }} />
                          {f.name}
                        </Label>
                        <span className="font-mono text-sm">{pcts[f.id].toFixed(0)}%</span>
                      </div>
                      <Slider
                        value={[pcts[f.id]]}
                        onValueChange={function(v) { changePct(f.id, v[0]); }}
                        max={100}
                        step={5}
                        data-testid={"slider-" + f.id}
                      />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {foods.leite && pcts.leite > 0 && currentWeight > 0 && (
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
                      <SelectItem value="cabra">Leite de Cabra</SelectItem>
                      <SelectItem value="petmilk">PetMilk</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label>Água (% do leite)</Label>
                    <span className="font-mono text-sm">{waterPct}%</span>
                  </div>
                  <Slider
                    value={[waterPct]}
                    onValueChange={function(v) { setWaterPct(v[0]); }}
                    min={0}
                    max={300}
                    step={10}
                  />
                  <p className="text-xs text-muted-foreground">0%=puro | 100%=1:1 | 200%=1:2</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {currentWeight > 0 && diet && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-secondary" />
                  Volume Total
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="volume-gauge">
                  <div
                    className={"volume-gauge-fill " + volStatus}
                    style={{ width: Math.min(100, (diet.totalVol / stomachMax) * 100) + "%" }}
                  />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Calculado:</span>
                  <span
                    className={"font-mono font-bold " + (volStatus === "danger" ? "text-destructive" : volStatus === "warning" ? "text-yellow-500" : "text-secondary")}
                    data-testid="total-volume"
                  >
                    {diet.totalVol.toFixed(0)} ml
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

          {currentWeight > 0 && diet && diet.items.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Quantidades Necessárias</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {diet.items.map(function(item) {
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl"
                      style={{ backgroundColor: item.color + "15", border: "1px solid " + item.color + "50" }}
                    >
                      <h4 className="font-medium mb-2" style={{ color: item.color }}>{item.name}</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <span className="text-muted-foreground">Energia:</span>
                        <span className="font-mono font-bold">{item.kcal.toFixed(0)} kcal</span>
                        {item.grams !== undefined && item.id !== "leite" && (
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
                        {item.id === "leite" && (
                          <>
                            <span className="text-muted-foreground">Leite:</span>
                            <span className="font-mono">{item.grams.toFixed(1)} g</span>
                            <span className="text-muted-foreground">Água:</span>
                            <span className="font-mono">{item.water.toFixed(1)} ml</span>
                            <span className="text-muted-foreground">Volume:</span>
                            <span className="font-mono">{item.vol.toFixed(0)} ml</span>
                            <span className="text-muted-foreground">Densidade:</span>
                            <span className="font-mono">{item.density.toFixed(2)} kcal/ml</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                <Separator />
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <h4 className="font-medium text-primary mb-2">Resumo</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span>
                    <span className="font-mono font-bold text-primary">{diet.totalKcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Volume:</span>
                    <span className={"font-mono font-bold " + (volStatus === "danger" ? "text-destructive" : "")}>
                      {diet.totalVol.toFixed(0)} ml
                    </span>
                    <span className="text-muted-foreground">Densidade:</span>
                    <span className="font-mono">{(diet.totalKcal / diet.totalVol).toFixed(2)} kcal/ml</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {(currentWeight <= 0 || !diet || diet.items.length === 0) && (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-medium mb-2">Configure a dieta</h3>
                <p className="text-sm text-muted-foreground">
                  {currentWeight <= 0 ? "Insira o peso para começar" : "Selecione os alimentos"}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default CalculatorPage;
