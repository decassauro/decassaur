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

function CalculatorPage() {
  const [mode, setMode] = useState("quick");
  const [animals, setAnimals] = useState([]);
  const [selectedAnimalId, setSelectedAnimalId] = useState("");
  const [manualWeight, setManualWeight] = useState("");
  const [activityFactor, setActivityFactor] = useState("adulto");
  const [saving, setSaving] = useState(false);
  
  const [sucedaneoPct, setSucedaneoPct] = useState(0);
  const [papaPct, setPapaPct] = useState(50);
  const [leitePct, setLeitePct] = useState(30);
  const [racaoTamPct, setRacaoTamPct] = useState(20);
  const [racaoGatoPct, setRacaoGatoPct] = useState(0);
  
  const [milkType, setMilkType] = useState("cabra");
  const [waterRatio, setWaterRatio] = useState(100);

  useEffect(() => {
    axios.get(`${API}/animals`).then(res => setAnimals(res.data)).catch(() => {});
  }, []);

  const selectedAnimal = animals.find(a => a.id === selectedAnimalId);
  const weight = mode === "quick" ? (parseFloat(manualWeight) || 0) : (selectedAnimal?.weight_kg || 0);
  const fa = activityFactor === "adulto" ? 1 : activityFactor === "manutencao" ? 2 : 3;
  const ned = weight > 0 ? 49 * Math.pow(weight, 0.75) * fa : 0;
  const stomachMax = 50 * weight;

  const totalPct = sucedaneoPct + papaPct + leitePct + racaoTamPct + racaoGatoPct;

  const dietInfo = useMemo(() => {
    if (ned <= 0) return null;
    
    let totalVol = 0;
    let totalKcal = 0;
    
    const sucedaneoKcal = ned * sucedaneoPct / 100;
    const sucedaneoVol = sucedaneoKcal > 0 ? (sucedaneoKcal / 1079) * 700 : 0;
    totalVol += sucedaneoVol;
    totalKcal += sucedaneoKcal;
    
    const papaKcal = ned * papaPct / 100;
    const papaVol = papaKcal > 0 ? (papaKcal / 1409) * 1249 : 0;
    totalVol += papaVol;
    totalKcal += papaKcal;
    
    const leiteKcal = ned * leitePct / 100;
    const leiteKcalG = milkType === "cabra" ? 5.30 : 5.27;
    const leiteGrams = leiteKcal / leiteKcalG;
    const leiteWater = leiteGrams * waterRatio / 100;
    const leiteVol = leiteGrams + leiteWater;
    totalVol += leiteVol;
    totalKcal += leiteKcal;
    
    const racaoTamKcal = ned * racaoTamPct / 100;
    const racaoTamGrams = racaoTamKcal / 3.24;
    totalVol += racaoTamGrams;
    totalKcal += racaoTamKcal;
    
    const racaoGatoKcal = ned * racaoGatoPct / 100;
    const racaoGatoGrams = racaoGatoKcal / 3.73;
    totalVol += racaoGatoGrams;
    totalKcal += racaoGatoKcal;
    
    return {
      sucedaneo: { kcal: sucedaneoKcal, vol: sucedaneoVol, scale: sucedaneoKcal / 1079 },
      papa: { kcal: papaKcal, vol: papaVol, scale: papaKcal / 1409 },
      leite: { kcal: leiteKcal, grams: leiteGrams, water: leiteWater, vol: leiteVol, density: leiteKcal / leiteVol },
      racaoTam: { kcal: racaoTamKcal, grams: racaoTamGrams },
      racaoGato: { kcal: racaoGatoKcal, grams: racaoGatoGrams },
      totalVol,
      totalKcal
    };
  }, [ned, sucedaneoPct, papaPct, leitePct, racaoTamPct, racaoGatoPct, milkType, waterRatio]);

  const volStatus = dietInfo && stomachMax > 0 ? (dietInfo.totalVol > stomachMax ? "danger" : dietInfo.totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";

  const resetAll = () => {
    setManualWeight("");
    setActivityFactor("adulto");
    setSucedaneoPct(0);
    setPapaPct(50);
    setLeitePct(30);
    setRacaoTamPct(20);
    setRacaoGatoPct(0);
    setWaterRatio(100);
  };

  const saveCalc = async () => {
    if (mode === "quick") { toast.info("Cadastre o animal para salvar"); return; }
    if (!selectedAnimal) { toast.error("Selecione um animal"); return; }
    setSaving(true);
    try {
      await axios.post(`${API}/calculate/full-diet`, {
        animal_id: selectedAnimal.id,
        weight_kg: selectedAnimal.weight_kg,
        activity_factor: activityFactor,
        energy_distribution: { sucedaneo_pct: sucedaneoPct, papa_pct: papaPct, leite_pct: leitePct, racao_tamandua_pct: racaoTamPct, racao_gato_pct: racaoGatoPct }
      });
      toast.success("Salvo!");
    } catch { toast.error("Erro"); }
    setSaving(false);
  };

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
                    <SelectItem value="none" disabled>Selecione um animal</SelectItem>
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
              <div onClick={() => setActivityFactor("adulto")} className={`p-3 rounded-xl cursor-pointer ${activityFactor === "adulto" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent"}`} data-testid="activity-adulto">
                <div className="flex justify-between"><span className="font-medium">Adulto Saudável</span><span className="font-mono font-bold text-primary">FA = 1</span></div>
              </div>
              <div onClick={() => setActivityFactor("manutencao")} className={`p-3 rounded-xl cursor-pointer ${activityFactor === "manutencao" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent"}`} data-testid="activity-manutencao">
                <div className="flex justify-between"><span className="font-medium">Manutenção</span><span className="font-mono font-bold text-primary">FA = 2</span></div>
              </div>
              <div onClick={() => setActivityFactor("jovem_doente")} className={`p-3 rounded-xl cursor-pointer ${activityFactor === "jovem_doente" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent"}`} data-testid="activity-jovem">
                <div className="flex justify-between"><span className="font-medium">Jovem / Doente</span><span className="font-mono font-bold text-primary">FA = 3</span></div>
              </div>
            </CardContent>
          </Card>

          {weight > 0 && (
            <Card className="bg-card border-border glow-orange">
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Zap className="w-5 h-5 text-primary" />NED</CardTitle></CardHeader>
              <CardContent className="text-center py-4">
                <p className="text-5xl font-mono font-bold text-primary" data-testid="ned-value">{ned.toFixed(0)}</p>
                <p className="text-muted-foreground mt-2">kcal/dia</p>
                <Separator className="my-4" />
                <p className="text-sm font-mono text-muted-foreground">49 × {weight}^0.75 × {fa}</p>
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
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Sucedâneo</Label><span className="font-mono text-sm">{sucedaneoPct}%</span></div>
                  <Slider value={[sucedaneoPct]} onValueChange={v => setSucedaneoPct(v[0])} max={100} step={5} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Papa de Tamanduá</Label><span className="font-mono text-sm">{papaPct}%</span></div>
                  <Slider value={[papaPct]} onValueChange={v => setPapaPct(v[0])} max={100} step={5} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Leite Diluído</Label><span className="font-mono text-sm">{leitePct}%</span></div>
                  <Slider value={[leitePct]} onValueChange={v => setLeitePct(v[0])} max={100} step={5} />
                </div>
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

          {leitePct > 0 && weight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Droplets className="w-5 h-5 text-purple-500" />Diluição do Leite</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <Select value={milkType} onValueChange={setMilkType}>
                    <SelectTrigger className="bg-muted"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cabra">Leite de Cabra</SelectItem>
                      <SelectItem value="petmilk">PetMilk</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Água (%)</Label><span className="font-mono text-sm">{waterRatio}%</span></div>
                  <Slider value={[waterRatio]} onValueChange={v => setWaterRatio(v[0])} min={0} max={300} step={10} />
                  <p className="text-xs text-muted-foreground">0%=puro | 100%=1:1 | 200%=1:2</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {weight > 0 && dietInfo && (
            <>
              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Droplets className="w-5 h-5 text-secondary" />Volume</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="volume-gauge"><div className={`volume-gauge-fill ${volStatus}`} style={{ width: `${Math.min(100, (dietInfo.totalVol / stomachMax) * 100)}%` }} /></div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Calculado:</span>
                    <span className={`font-mono font-bold ${volStatus === "danger" ? "text-destructive" : "text-secondary"}`}>{dietInfo.totalVol.toFixed(0)} ml</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Máximo:</span>
                    <span className="font-mono">{stomachMax.toFixed(0)} ml</span>
                  </div>
                  {volStatus === "danger" && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Volume Alto!</AlertTitle><AlertDescription>Fracione em refeições.</AlertDescription></Alert>}
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="text-lg">Quantidades</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {sucedaneoPct > 0 && <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/30"><p className="font-medium text-orange-500">Sucedâneo</p><p className="text-sm">{dietInfo.sucedaneo.kcal.toFixed(0)} kcal • {dietInfo.sucedaneo.vol.toFixed(0)} ml • Escala: {dietInfo.sucedaneo.scale.toFixed(2)}×</p></div>}
                  {papaPct > 0 && <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30"><p className="font-medium text-green-500">Papa de Tamanduá</p><p className="text-sm">{dietInfo.papa.kcal.toFixed(0)} kcal • {dietInfo.papa.vol.toFixed(0)} ml • Escala: {dietInfo.papa.scale.toFixed(2)}×</p></div>}
                  {leitePct > 0 && <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30"><p className="font-medium text-purple-500">{milkType === "cabra" ? "Leite de Cabra" : "PetMilk"}</p><p className="text-sm">{dietInfo.leite.kcal.toFixed(0)} kcal • {dietInfo.leite.grams.toFixed(1)}g leite + {dietInfo.leite.water.toFixed(1)}ml água = {dietInfo.leite.vol.toFixed(0)} ml</p></div>}
                  {racaoTamPct > 0 && <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30"><p className="font-medium text-yellow-500">Ração de Tamanduá</p><p className="text-sm">{dietInfo.racaoTam.kcal.toFixed(0)} kcal • <span className="font-bold">{dietInfo.racaoTam.grams.toFixed(1)} gramas</span></p></div>}
                  {racaoGatoPct > 0 && <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30"><p className="font-medium text-amber-500">Ração de Gato</p><p className="text-sm">{dietInfo.racaoGato.kcal.toFixed(0)} kcal • <span className="font-bold">{dietInfo.racaoGato.grams.toFixed(1)} gramas</span></p></div>}
                  <Separator />
                  <div className="p-3 rounded-lg bg-primary/10 border border-primary/30">
                    <p className="font-medium text-primary">Total</p>
                    <p className="text-sm">{dietInfo.totalKcal.toFixed(0)} kcal • {dietInfo.totalVol.toFixed(0)} ml</p>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {(weight <= 0 || !dietInfo) && (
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

export default CalculatorPage;
