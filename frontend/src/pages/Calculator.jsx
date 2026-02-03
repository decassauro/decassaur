import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const K_CONSTANT = 49;

const FOODS = [
  { id: "sucedaneo", name: "Sucedâneo", desc: "1079 kcal base", kcal_base: 1079, vol_base: 700, color: "hsl(24, 95%, 53%)" },
  { id: "papa", name: "Papa de Tamanduá", desc: "1409 kcal base", kcal_base: 1409, vol_base: 1249, color: "hsl(142, 70%, 45%)" },
  { id: "leite", name: "Leite Diluído", desc: "Cabra ou PetMilk", kcal_per_g: 5.30, color: "hsl(280, 65%, 60%)" },
  { id: "racao_tam", name: "Ração Tamanduá", desc: "324 kcal/100g", kcal_per_g: 3.24, color: "hsl(43, 74%, 66%)" },
  { id: "racao_gato", name: "Ração Gato", desc: "373 kcal/100g", kcal_per_g: 3.73, color: "hsl(27, 87%, 67%)" }
];

const ACTIVITY = [
  { key: "adulto", label: "Adulto Saudável", value: 1 },
  { key: "manutencao", label: "Manutenção", value: 2 },
  { key: "jovem_doente", label: "Jovem / Doente", value: 3 }
];

export default function CalculatorPage() {
  const [mode, setMode] = useState("quick");
  const [animals, setAnimals] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState("adulto");
  const [selected, setSelected] = useState({ sucedaneo: false, papa: true, leite: true, racao_tam: true, racao_gato: false });
  const [pct, setPct] = useState({ sucedaneo: 0, papa: 50, leite: 30, racao_tam: 20, racao_gato: 0 });
  const [milkType, setMilkType] = useState("cabra");
  const [waterRatio, setWaterRatio] = useState(100);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    axios.get(`${API}/animals`).then(r => setAnimals(r.data)).catch(() => {});
  }, []);

  const currentWeight = mode === "quick" ? parseFloat(weight) || 0 : selectedAnimal?.weight_kg || 0;
  const fa = ACTIVITY.find(a => a.key === activity)?.value || 1;
  const ned = currentWeight > 0 ? K_CONSTANT * Math.pow(currentWeight, 0.75) * fa : 0;
  const stomachMin = 25 * currentWeight;
  const stomachMax = 50 * currentWeight;

  const toggleFood = (id) => {
    const newSelected = { ...selected, [id]: !selected[id] };
    setSelected(newSelected);
    // Redistribute
    const active = Object.entries(newSelected).filter(([,v]) => v).map(([k]) => k);
    if (active.length > 0) {
      const share = Math.floor(100 / active.length);
      const newPct = { sucedaneo: 0, papa: 0, leite: 0, racao_tam: 0, racao_gato: 0 };
      active.forEach((k, i) => { newPct[k] = i === 0 ? 100 - share * (active.length - 1) : share; });
      setPct(newPct);
    }
  };

  const adjustPct = (id, val) => {
    const newPct = { ...pct, [id]: val };
    const activeIds = Object.entries(selected).filter(([,v]) => v).map(([k]) => k);
    const total = activeIds.reduce((s, k) => s + newPct[k], 0);
    if (total > 100) {
      const excess = total - 100;
      const others = activeIds.filter(k => k !== id && newPct[k] > 0);
      const otherSum = others.reduce((s, k) => s + newPct[k], 0);
      others.forEach(k => { newPct[k] = Math.max(0, newPct[k] - (newPct[k] / otherSum) * excess); });
    }
    setPct(newPct);
  };

  const diet = useMemo(() => {
    if (ned <= 0) return null;
    const items = [];
    let totalVol = 0, totalKcal = 0;
    
    FOODS.forEach(f => {
      if (!selected[f.id] || pct[f.id] <= 0) return;
      const kcal = ned * (pct[f.id] / 100);
      let vol = 0, extra = {};
      
      if (f.kcal_base) {
        const scale = kcal / f.kcal_base;
        vol = f.vol_base * scale;
        extra = { scale, unit: "ml" };
      } else if (f.id === "leite") {
        const kcalG = milkType === "cabra" ? 5.30 : 5.27;
        const grams = kcal / kcalG;
        const water = grams * (waterRatio / 100);
        vol = grams + water;
        extra = { grams, water, density: kcal / vol, unit: "ml" };
      } else {
        const grams = kcal / f.kcal_per_g;
        vol = grams;
        extra = { grams, unit: "g" };
      }
      
      items.push({ ...f, kcal, vol, ...extra });
      totalVol += vol;
      totalKcal += kcal;
    });
    
    return { items, totalVol, totalKcal };
  }, [ned, selected, pct, milkType, waterRatio]);

  const volStatus = diet && stomachMax > 0 ? (diet.totalVol > stomachMax ? "danger" : diet.totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";

  const saveCalc = async () => {
    if (mode === "quick") { toast.info("Cadastre o animal para salvar"); return; }
    if (!selectedAnimal) { toast.error("Selecione um animal"); return; }
    setSaving(true);
    try {
      await axios.post(`${API}/calculate/full-diet`, {
        animal_id: selectedAnimal.id, weight_kg: selectedAnimal.weight_kg, activity_factor: activity,
        energy_distribution: { sucedaneo_pct: pct.sucedaneo, papa_pct: pct.papa, leite_pct: pct.leite, racao_tamandua_pct: pct.racao_tam, racao_gato_pct: pct.racao_gato },
        milk_dilution: { milk_type: milkType === "cabra" ? "leite_cabra" : "petmilk", water_ml: diet?.items.find(i => i.id === "leite")?.water || 0 }
      });
      toast.success("Salvo!");
    } catch { toast.error("Erro ao salvar"); }
    setSaving(false);
  };

  const totalPct = Object.entries(selected).filter(([,v]) => v).reduce((s, [k]) => s + pct[k], 0);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Calculator className="w-8 h-8 text-primary" />Calculadora
          </h1>
          <p className="text-muted-foreground mt-1">Calcule necessidades e monte a dieta</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { setWeight(""); setActivity("adulto"); setSelected({ sucedaneo: false, papa: true, leite: true, racao_tam: true, racao_gato: false }); setPct({ sucedaneo: 0, papa: 50, leite: 30, racao_tam: 20, racao_gato: 0 }); }} className="gap-2">
            <RotateCcw className="w-4 h-4" />Resetar
          </Button>
          {mode === "registered" && <Button className="btn-primary gap-2" onClick={saveCalc} disabled={saving}><Save className="w-4 h-4" />{saving ? "..." : "Salvar"}</Button>}
        </div>
      </div>

      <Tabs value={mode} onValueChange={setMode}>
        <TabsList className="grid w-full grid-cols-2 bg-muted">
          <TabsTrigger value="quick" className="gap-2"><Calculator className="w-4 h-4" />Cálculo Rápido</TabsTrigger>
          <TabsTrigger value="registered" className="gap-2"><PawPrint className="w-4 h-4" />Animal Cadastrado</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Col 1: Weight & Activity */}
        <div className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Scale className="w-5 h-5 text-primary" />{mode === "quick" ? "Peso" : "Animal"}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {mode === "quick" ? (
                <div className="space-y-2">
                  <Label>Peso (kg)</Label>
                  <Input type="number" step="0.1" min="0.1" placeholder="Ex: 25.5" value={weight} onChange={e => setWeight(e.target.value)} className="bg-muted font-mono text-lg" data-testid="weight-input" />
                </div>
              ) : (
                <Select value={selectedAnimal?.id || ""} onValueChange={v => setSelectedAnimal(animals.find(a => a.id === v))}>
                  <SelectTrigger className="bg-muted"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{animals.map(a => <SelectItem key={a.id} value={a.id}>{a.name} - {a.weight_kg}kg</SelectItem>)}</SelectContent>
                </Select>
              )}
              {currentWeight > 0 && <div className="p-4 rounded-xl bg-primary/10 border border-primary/30"><p className="text-sm text-muted-foreground">Peso:</p><p className="text-2xl font-mono font-bold text-primary">{currentWeight} kg</p></div>}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-lg">Fator de Atividade</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {ACTIVITY.map(a => (
                <div key={a.key} onClick={() => setActivity(a.key)} className={`p-3 rounded-xl cursor-pointer transition-all ${activity === a.key ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent hover:border-muted"}`} data-testid={`activity-${a.key}`}>
                  <div className="flex justify-between"><span className="font-medium">{a.label}</span><span className="font-mono font-bold text-primary">FA = {a.value}</span></div>
                </div>
              ))}
            </CardContent>
          </Card>

          {currentWeight > 0 && (
            <Card className="bg-card border-border glow-orange">
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Zap className="w-5 h-5 text-primary" />NED</CardTitle></CardHeader>
              <CardContent className="text-center py-4">
                <p className="text-5xl font-mono font-bold text-primary" data-testid="ned-value">{ned.toFixed(0)}</p>
                <p className="text-muted-foreground mt-2">kcal/dia</p>
                <Separator className="my-4" />
                <p className="text-sm font-mono text-muted-foreground">49 × {currentWeight}^0.75 × {fa}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Col 2: Food Selection & Distribution */}
        <div className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-lg">Selecione os Alimentos</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {FOODS.map(f => (
                <div key={f.id} onClick={() => toggleFood(f.id)} className={`p-3 rounded-xl cursor-pointer flex items-center gap-3 transition-all ${selected[f.id] ? "bg-muted border-2" : "bg-muted/30 border-2 border-transparent hover:border-muted"}`} style={selected[f.id] ? { borderColor: f.color, backgroundColor: `${f.color}15` } : {}} data-testid={`food-${f.id}`}>
                  <Checkbox checked={selected[f.id]} className="pointer-events-none" />
                  <div className="flex-1"><p className="font-medium" style={selected[f.id] ? { color: f.color } : {}}>{f.name}</p><p className="text-xs text-muted-foreground">{f.desc}</p></div>
                </div>
              ))}
            </CardContent>
          </Card>

          {Object.values(selected).some(v => v) && currentWeight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-lg">Distribuição</CardTitle><p className="text-sm text-muted-foreground">Total: <span className={totalPct !== 100 ? "text-destructive" : "text-primary"}>{totalPct.toFixed(0)}%</span></p></CardHeader>
              <CardContent className="space-y-4">
                <div className="h-6 rounded-full overflow-hidden bg-muted flex">
                  {FOODS.filter(f => selected[f.id] && pct[f.id] > 0).map(f => (
                    <div key={f.id} style={{ width: `${pct[f.id]}%`, backgroundColor: f.color }} className="flex items-center justify-center text-xs font-bold text-black">{pct[f.id] >= 10 && `${pct[f.id].toFixed(0)}%`}</div>
                  ))}
                </div>
                {FOODS.filter(f => selected[f.id]).map(f => (
                  <div key={f.id} className="space-y-2">
                    <div className="flex justify-between"><Label className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm" style={{ backgroundColor: f.color }} />{f.name}</Label><span className="font-mono text-sm">{pct[f.id].toFixed(0)}%</span></div>
                    <Slider value={[pct[f.id]]} onValueChange={([v]) => adjustPct(f.id, v)} max={100} step={5} data-testid={`slider-${f.id}`} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {selected.leite && pct.leite > 0 && currentWeight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Droplets className="w-5 h-5" style={{ color: FOODS[2].color }} />Diluição do Leite</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2"><Label>Tipo</Label>
                  <Select value={milkType} onValueChange={setMilkType}><SelectTrigger className="bg-muted"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cabra">Leite de Cabra</SelectItem><SelectItem value="petmilk">PetMilk</SelectItem></SelectContent></Select>
                </div>
                <div className="space-y-2"><div className="flex justify-between"><Label>Água (% do leite)</Label><span className="font-mono text-sm">{waterRatio}%</span></div><Slider value={[waterRatio]} onValueChange={([v]) => setWaterRatio(v)} min={0} max={300} step={10} /><p className="text-xs text-muted-foreground">0%=puro | 100%=1:1 | 200%=1:2</p></div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Col 3: Results */}
        <div className="space-y-6">
          {currentWeight > 0 && diet && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Droplets className="w-5 h-5 text-secondary" />Volume Total</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="volume-gauge"><div className={`volume-gauge-fill ${volStatus}`} style={{ width: `${Math.min(100, (diet.totalVol / stomachMax) * 100)}%` }} /></div>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Calculado:</span><span className={`font-mono font-bold ${volStatus === "danger" ? "text-destructive" : volStatus === "warning" ? "text-yellow-500" : "text-secondary"}`} data-testid="total-volume">{diet.totalVol.toFixed(0)} ml</span></div>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Capacidade:</span><span className="font-mono">{stomachMin.toFixed(0)} - {stomachMax.toFixed(0)} ml</span></div>
                {volStatus === "danger" && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Volume Excessivo!</AlertTitle><AlertDescription>Fracione em múltiplas refeições.</AlertDescription></Alert>}
              </CardContent>
            </Card>
          )}

          {currentWeight > 0 && diet && diet.items.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-lg">Quantidades Necessárias</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {diet.items.map(item => (
                  <div key={item.id} className="p-4 rounded-xl" style={{ backgroundColor: `${item.color}15`, borderColor: `${item.color}50`, borderWidth: 1 }}>
                    <h4 className="font-medium mb-2" style={{ color: item.color }}>{item.name}</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-muted-foreground">Energia:</span><span className="font-mono font-bold">{item.kcal.toFixed(0)} kcal</span>
                      {item.grams !== undefined && item.id !== "leite" && (<><span className="text-muted-foreground">Quantidade:</span><span className="font-mono font-bold">{item.grams.toFixed(1)} g</span></>)}
                      {item.scale !== undefined && (<><span className="text-muted-foreground">Volume:</span><span className="font-mono">{item.vol.toFixed(0)} ml</span><span className="text-muted-foreground">Escala:</span><span className="font-mono">{item.scale.toFixed(2)}×</span></>)}
                      {item.id === "leite" && (<><span className="text-muted-foreground">Leite:</span><span className="font-mono">{item.grams.toFixed(1)} g</span><span className="text-muted-foreground">Água:</span><span className="font-mono">{item.water.toFixed(1)} ml</span><span className="text-muted-foreground">Volume:</span><span className="font-mono">{item.vol.toFixed(0)} ml</span><span className="text-muted-foreground">Densidade:</span><span className="font-mono">{item.density.toFixed(2)} kcal/ml</span></>)}
                    </div>
                  </div>
                ))}
                <Separator />
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <h4 className="font-medium text-primary mb-2">Resumo</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Energia:</span><span className="font-mono font-bold text-primary">{diet.totalKcal.toFixed(0)} kcal</span>
                    <span className="text-muted-foreground">Volume:</span><span className={`font-mono font-bold ${volStatus === "danger" ? "text-destructive" : ""}`}>{diet.totalVol.toFixed(0)} ml</span>
                    <span className="text-muted-foreground">Densidade:</span><span className="font-mono">{(diet.totalKcal / diet.totalVol).toFixed(2)} kcal/ml</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {(currentWeight <= 0 || !diet || diet.items.length === 0) && (
            <Card className="bg-card border-border"><CardContent className="p-8 text-center"><Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" /><h3 className="font-medium mb-2">Configure a dieta</h3><p className="text-sm text-muted-foreground">{currentWeight <= 0 ? "Insira o peso para começar" : "Selecione os alimentos"}</p></CardContent></Card>
          )}
        </div>
      </div>
    </div>
  );
}
