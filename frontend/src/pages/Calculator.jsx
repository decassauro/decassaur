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
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function CalculatorPage() {
  const [mode, setMode] = useState("quick");
  const [animals, setAnimals] = useState([]);
  const [selectedAnimalId, setSelectedAnimalId] = useState("");
  const [manualWeight, setManualWeight] = useState("");
  const [activityFactor, setActivityFactor] = useState("adulto");
  const [saving, setSaving] = useState(false);
  
  const [sucedaneoPct, setSucedaneoPct] = useState(0);
  const [papaPct, setPapaPct] = useState(50);
  const [leiteCabraPct, setLeiteCabraPct] = useState(20);
  const [petmilkPct, setPetmilkPct] = useState(0);
  const [racaoTamPct, setRacaoTamPct] = useState(30);
  const [racaoGatoPct, setRacaoGatoPct] = useState(0);

  useEffect(() => {
    axios.get(API + "/animals").then(res => setAnimals(res.data)).catch(() => {});
  }, []);

  const selectedAnimal = animals.find(a => a.id === selectedAnimalId);
  const weight = mode === "quick" ? (parseFloat(manualWeight) || 0) : (selectedAnimal ? selectedAnimal.weight_kg : 0);
  const fa = activityFactor === "adulto" ? 1 : activityFactor === "manutencao" ? 2 : 3;
  const ned = weight > 0 ? 49 * Math.pow(weight, 0.75) * fa : 0;
  const stomachMax = 50 * weight;
  const totalPct = sucedaneoPct + papaPct + leiteCabraPct + petmilkPct + racaoTamPct + racaoGatoPct;

  const diet = useMemo(() => {
    if (ned <= 0) return null;
    
    let totalVol = 0;
    let totalKcal = 0;
    const items = [];
    
    if (sucedaneoPct > 0) {
      const kcal = ned * sucedaneoPct / 100;
      const scale = kcal / 1079;
      const vol = 700 * scale;
      items.push({ id: "sucedaneo", name: "Sucedâneo", type: "recipe", kcal: kcal, vol: vol, scale: scale,
        ingredients: [
          { name: "Água", qty: 400 * scale, unit: "ml" },
          { name: "Leite em pó", qty: 150 * scale, unit: "g" },
          { name: "Creme de leite", qty: 50 * scale, unit: "g" },
          { name: "Ovo cru", qty: 3 * scale, unit: "un" },
          { name: "Aminomix", qty: 10 * scale, unit: "g" }
        ]
      });
      totalVol += vol;
      totalKcal += kcal;
    }
    
    if (papaPct > 0) {
      const kcal = ned * papaPct / 100;
      const scale = kcal / 1409;
      const vol = 1249 * scale;
      items.push({ id: "papa", name: "Papa de Tamanduá", type: "recipe", kcal: kcal, vol: vol, scale: scale,
        ingredients: [
          { name: "Água", qty: 600 * scale, unit: "ml" },
          { name: "Banana", qty: 200 * scale, unit: "g" },
          { name: "Mamão", qty: 100 * scale, unit: "g" },
          { name: "Beterraba", qty: 60 * scale, unit: "g" },
          { name: "Ração de tamanduá", qty: 150 * scale, unit: "g" },
          { name: "Terra de cupim", qty: 30 * scale, unit: "g" },
          { name: "Coração bovino", qty: 60 * scale, unit: "g" },
          { name: "Ovo cru", qty: 4 * scale, unit: "un" },
          { name: "Nutralife", qty: 44 * scale, unit: "g" },
          { name: "Aminomix", qty: 5 * scale, unit: "g" }
        ]
      });
      totalVol += vol;
      totalKcal += kcal;
    }
    
    if (leiteCabraPct > 0) {
      const kcal = ned * leiteCabraPct / 100;
      const leiteG = kcal / 5.30;
      const aguaMl = leiteG;
      const vol = leiteG + aguaMl;
      items.push({ id: "leite_cabra", name: "Leite de Cabra", type: "recipe", kcal: kcal, vol: vol,
        ingredients: [
          { name: "Leite de cabra (pó)", qty: leiteG, unit: "g" },
          { name: "Água", qty: aguaMl, unit: "ml" }
        ]
      });
      totalVol += vol;
      totalKcal += kcal;
    }
    
    if (petmilkPct > 0) {
      const kcal = ned * petmilkPct / 100;
      const leiteG = kcal / 5.27;
      const aguaMl = leiteG;
      const vol = leiteG + aguaMl;
      items.push({ id: "petmilk", name: "PetMilk", type: "recipe", kcal: kcal, vol: vol,
        ingredients: [
          { name: "PetMilk (pó)", qty: leiteG, unit: "g" },
          { name: "Água", qty: aguaMl, unit: "ml" }
        ]
      });
      totalVol += vol;
      totalKcal += kcal;
    }
    
    if (racaoTamPct > 0) {
      const kcal = ned * racaoTamPct / 100;
      const grams = kcal / 3.24;
      items.push({ id: "racao_tam", name: "Ração de Tamanduá", type: "racao", kcal: kcal, grams: grams });
      totalVol += grams;
      totalKcal += kcal;
    }
    
    if (racaoGatoPct > 0) {
      const kcal = ned * racaoGatoPct / 100;
      const grams = kcal / 3.73;
      items.push({ id: "racao_gato", name: "Ração de Gato", type: "racao", kcal: kcal, grams: grams });
      totalVol += grams;
      totalKcal += kcal;
    }
    
    return { items: items, totalVol: totalVol, totalKcal: totalKcal };
  }, [ned, sucedaneoPct, papaPct, leiteCabraPct, petmilkPct, racaoTamPct, racaoGatoPct]);

  const volStatus = diet && stomachMax > 0 ? (diet.totalVol > stomachMax ? "danger" : diet.totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";

  const resetAll = () => {
    setManualWeight("");
    setActivityFactor("adulto");
    setSucedaneoPct(0);
    setPapaPct(50);
    setLeiteCabraPct(20);
    setPetmilkPct(0);
    setRacaoTamPct(30);
    setRacaoGatoPct(0);
  };

  const saveCalc = async () => {
    if (mode === "quick") { toast.info("Cadastre o animal para salvar"); return; }
    if (!selectedAnimal) { toast.error("Selecione um animal"); return; }
    setSaving(true);
    try {
      await axios.post(API + "/calculate/full-diet", {
        animal_id: selectedAnimal.id,
        weight_kg: selectedAnimal.weight_kg,
        activity_factor: activityFactor,
        energy_distribution: {
          sucedaneo_pct: sucedaneoPct,
          papa_pct: papaPct,
          leite_cabra_pct: leiteCabraPct,
          petmilk_pct: petmilkPct,
          racao_tamandua_pct: racaoTamPct,
          racao_gato_pct: racaoGatoPct
        }
      });
      toast.success("Salvo no histórico!");
    } catch (e) { toast.error("Erro ao salvar"); }
    setSaving(false);
  };

  const [expanded, setExpanded] = useState({});
  const toggleExpand = (id) => setExpanded(prev => {
    const newExp = {};
    newExp[id] = !prev[id];
    return Object.assign({}, prev, newExp);
  });

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3"><Calculator className="w-8 h-8 text-primary" />Calculadora</h1>
          <p className="text-muted-foreground mt-1">Calcule necessidades e monte a dieta</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetAll} className="gap-2"><RotateCcw className="w-4 h-4" />Resetar</Button>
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
        <div className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Scale className="w-5 h-5 text-primary" />{mode === "quick" ? "Peso" : "Animal"}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {mode === "quick" ? (
                <div className="space-y-2">
                  <Label>Peso (kg)</Label>
                  <Input type="number" step="0.1" min="0.1" placeholder="Ex: 25.5" value={manualWeight} onChange={e => setManualWeight(e.target.value)} className="bg-muted font-mono text-lg" data-testid="weight-input" />
                </div>
              ) : (
                <Select value={selectedAnimalId} onValueChange={setSelectedAnimalId}>
                  <SelectTrigger className="bg-muted"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {animals.length > 0 && animals.map(a => <SelectItem key={a.id} value={a.id}>{a.name} - {a.weight_kg}kg</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              {weight > 0 && <div className="p-4 rounded-xl bg-primary/10 border border-primary/30"><p className="text-sm text-muted-foreground">Peso:</p><p className="text-2xl font-mono font-bold text-primary">{weight} kg</p></div>}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-lg">Fator de Atividade</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div onClick={() => setActivityFactor("adulto")} className={"p-3 rounded-xl cursor-pointer " + (activityFactor === "adulto" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent")}>
                <div className="flex justify-between"><span className="font-medium">Adulto Saudável</span><span className="font-mono font-bold text-primary">FA = 1</span></div>
              </div>
              <div onClick={() => setActivityFactor("manutencao")} className={"p-3 rounded-xl cursor-pointer " + (activityFactor === "manutencao" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent")}>
                <div className="flex justify-between"><span className="font-medium">Manutenção</span><span className="font-mono font-bold text-primary">FA = 2</span></div>
              </div>
              <div onClick={() => setActivityFactor("jovem_doente")} className={"p-3 rounded-xl cursor-pointer " + (activityFactor === "jovem_doente" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent")}>
                <div className="flex justify-between"><span className="font-medium">Jovem / Doente</span><span className="font-mono font-bold text-primary">FA = 3</span></div>
              </div>
            </CardContent>
          </Card>

          {weight > 0 && (
            <Card className="bg-card border-border glow-orange">
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Zap className="w-5 h-5 text-primary" />NED</CardTitle></CardHeader>
              <CardContent className="text-center py-4">
                <p className="text-5xl font-mono font-bold text-primary">{ned.toFixed(0)}</p>
                <p className="text-muted-foreground mt-2">kcal/dia</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {weight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Distribuição</CardTitle>
                <p className="text-sm text-muted-foreground">Total: <span className={totalPct !== 100 ? "text-destructive" : "text-primary"}>{totalPct}%</span></p>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-muted-foreground font-medium">RECEITAS (volume em ml)</p>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Sucedâneo</Label><span className="font-mono text-sm">{sucedaneoPct}%</span></div>
                  <Slider value={[sucedaneoPct]} onValueChange={v => setSucedaneoPct(v[0])} max={100} step={5} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Papa de Tamanduá</Label><span className="font-mono text-sm">{papaPct}%</span></div>
                  <Slider value={[papaPct]} onValueChange={v => setPapaPct(v[0])} max={100} step={5} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Leite de Cabra</Label><span className="font-mono text-sm">{leiteCabraPct}%</span></div>
                  <Slider value={[leiteCabraPct]} onValueChange={v => setLeiteCabraPct(v[0])} max={100} step={5} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>PetMilk</Label><span className="font-mono text-sm">{petmilkPct}%</span></div>
                  <Slider value={[petmilkPct]} onValueChange={v => setPetmilkPct(v[0])} max={100} step={5} />
                </div>
                
                <Separator />
                <p className="text-xs text-muted-foreground font-medium">RAÇÕES (em gramas)</p>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Ração de Tamanduá</Label><span className="font-mono text-sm">{racaoTamPct}%</span></div>
                  <Slider value={[racaoTamPct]} onValueChange={v => setRacaoTamPct(v[0])} max={100} step={5} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Ração de Gato</Label><span className="font-mono text-sm">{racaoGatoPct}%</span></div>
                  <Slider value={[racaoGatoPct]} onValueChange={v => setRacaoGatoPct(v[0])} max={100} step={5} />
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {weight > 0 && diet && (
            <>
              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Droplets className="w-5 h-5 text-secondary" />Volume Total</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="volume-gauge"><div className={"volume-gauge-fill " + volStatus} style={{ width: Math.min(100, (diet.totalVol / stomachMax) * 100) + "%" }} /></div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Calculado:</span>
                    <span className={"font-mono font-bold " + (volStatus === "danger" ? "text-destructive" : "text-secondary")}>{diet.totalVol.toFixed(0)} ml</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Máximo:</span>
                    <span className="font-mono">{stomachMax.toFixed(0)} ml</span>
                  </div>
                  {volStatus === "danger" && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Volume Alto!</AlertTitle><AlertDescription>Fracione em refeições.</AlertDescription></Alert>}
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="text-lg">Quantidades por Ingrediente</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <RecipeItem item={diet.items.find(i => i.id === "sucedaneo")} expanded={expanded} toggle={toggleExpand} color="#f97316" />
                  <RecipeItem item={diet.items.find(i => i.id === "papa")} expanded={expanded} toggle={toggleExpand} color="#22c55e" />
                  <RecipeItem item={diet.items.find(i => i.id === "leite_cabra")} expanded={expanded} toggle={toggleExpand} color="#a855f7" />
                  <RecipeItem item={diet.items.find(i => i.id === "petmilk")} expanded={expanded} toggle={toggleExpand} color="#ec4899" />
                  <RacaoItem item={diet.items.find(i => i.id === "racao_tam")} color="#eab308" />
                  <RacaoItem item={diet.items.find(i => i.id === "racao_gato")} color="#fb923c" />
                  
                  <Separator />
                  <div className="p-3 rounded-lg bg-primary/10 border border-primary/30">
                    <p className="font-medium text-primary">Total da Dieta</p>
                    <p className="text-sm">{diet.totalKcal.toFixed(0)} kcal • {diet.totalVol.toFixed(0)} ml/g</p>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {(weight <= 0 || !diet) && (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-medium mb-2">Configure a dieta</h3>
                <p className="text-sm text-muted-foreground">{weight <= 0 ? "Insira o peso para começar" : "Ajuste a distribuição"}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function RecipeItem({ item, expanded, toggle, color }) {
  if (!item) return null;
  const isOpen = expanded[item.id];
  
  return (
    <div className="p-3 rounded-lg" style={{ backgroundColor: color + "15", border: "1px solid " + color + "50" }}>
      <div className="flex justify-between items-center cursor-pointer" onClick={() => toggle(item.id)}>
        <div>
          <p className="font-medium" style={{ color: color }}>{item.name}</p>
          <p className="text-sm">{item.kcal.toFixed(0)} kcal • <span className="font-bold">{item.vol.toFixed(0)} ml</span></p>
        </div>
        <ChevronDown className={"w-5 h-5 transition-transform " + (isOpen ? "rotate-180" : "")} />
      </div>
      {isOpen && (
        <div className="mt-3 pt-3 border-t border-border/50 space-y-1">
          {item.ingredients.map((ing, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span>{ing.name}</span>
              <span className="font-mono">{ing.qty.toFixed(1)} {ing.unit}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RacaoItem({ item, color }) {
  if (!item) return null;
  return (
    <div className="p-3 rounded-lg" style={{ backgroundColor: color + "15", border: "1px solid " + color + "50" }}>
      <p className="font-medium" style={{ color: color }}>{item.name}</p>
      <p className="text-sm">{item.kcal.toFixed(0)} kcal • <span className="font-bold">{item.grams.toFixed(1)} gramas</span></p>
    </div>
  );
}

export default CalculatorPage;
