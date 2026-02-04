import React, { useEffect, useState, useMemo } from "react";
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

const API = process.env.REACT_APP_BACKEND_URL + "/api";

function calcSucedaneo(ned, pct) {
  if (pct <= 0) return null;
  const kcal = ned * pct / 100;
  const scale = kcal / 1079;
  const vol = 700 * scale;
  return { id: "sucedaneo", name: "Sucedâneo", kcal, vol, scale, 
    ing: "Água: " + (400*scale).toFixed(1) + "ml, Leite pó: " + (150*scale).toFixed(1) + "g, Creme: " + (50*scale).toFixed(1) + "g, Ovo: " + (3*scale).toFixed(1) + "un, Aminomix: " + (10*scale).toFixed(1) + "g" };
}

function calcPapa(ned, pct) {
  if (pct <= 0) return null;
  const kcal = ned * pct / 100;
  const scale = kcal / 1409;
  const vol = 1249 * scale;
  return { id: "papa", name: "Papa de Tamanduá", kcal, vol, scale,
    ing: "Água: " + (600*scale).toFixed(1) + "ml, Banana: " + (200*scale).toFixed(1) + "g, Mamão: " + (100*scale).toFixed(1) + "g, Beterraba: " + (60*scale).toFixed(1) + "g, Ração: " + (150*scale).toFixed(1) + "g, Terra cupim: " + (30*scale).toFixed(1) + "g, Coração: " + (60*scale).toFixed(1) + "g, Ovo: " + (4*scale).toFixed(1) + "un, Nutralife: " + (44*scale).toFixed(1) + "g, Aminomix: " + (5*scale).toFixed(1) + "g" };
}

function calcLeiteCabra(ned, pct) {
  if (pct <= 0) return null;
  const kcal = ned * pct / 100;
  const g = kcal / 5.30;
  const vol = g * 2;
  return { id: "leite_cabra", name: "Leite de Cabra", kcal, vol,
    ing: "Leite pó: " + g.toFixed(1) + "g, Água: " + g.toFixed(1) + "ml" };
}

function calcPetmilk(ned, pct) {
  if (pct <= 0) return null;
  const kcal = ned * pct / 100;
  const g = kcal / 5.27;
  const vol = g * 2;
  return { id: "petmilk", name: "PetMilk", kcal, vol,
    ing: "PetMilk pó: " + g.toFixed(1) + "g, Água: " + g.toFixed(1) + "ml" };
}

function calcRacaoTam(ned, pct) {
  if (pct <= 0) return null;
  const kcal = ned * pct / 100;
  const g = kcal / 3.24;
  return { id: "racao_tam", name: "Ração de Tamanduá", kcal, grams: g };
}

function calcRacaoGato(ned, pct) {
  if (pct <= 0) return null;
  const kcal = ned * pct / 100;
  const g = kcal / 3.73;
  return { id: "racao_gato", name: "Ração de Gato", kcal, grams: g };
}

function CalculatorPage() {
  const [mode, setMode] = useState("quick");
  const [animals, setAnimals] = useState([]);
  const [animalId, setAnimalId] = useState("");
  const [manualWeight, setManualWeight] = useState("");
  const [fa, setFa] = useState("adulto");
  const [saving, setSaving] = useState(false);
  
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(50);
  const [p3, setP3] = useState(20);
  const [p4, setP4] = useState(0);
  const [p5, setP5] = useState(30);
  const [p6, setP6] = useState(0);
  
  const [exp, setExp] = useState("");

  useEffect(function() {
    axios.get(API + "/animals").then(function(r) { setAnimals(r.data); }).catch(function() {});
  }, []);

  var animal = animals.find(function(a) { return a.id === animalId; });
  var weight = mode === "quick" ? (parseFloat(manualWeight) || 0) : (animal ? animal.weight_kg : 0);
  var faVal = fa === "adulto" ? 1 : fa === "manutencao" ? 2 : 3;
  var ned = weight > 0 ? 49 * Math.pow(weight, 0.75) * faVal : 0;
  var stomachMax = 50 * weight;
  var totalPct = p1 + p2 + p3 + p4 + p5 + p6;

  var r1 = calcSucedaneo(ned, p1);
  var r2 = calcPapa(ned, p2);
  var r3 = calcLeiteCabra(ned, p3);
  var r4 = calcPetmilk(ned, p4);
  var r5 = calcRacaoTam(ned, p5);
  var r6 = calcRacaoGato(ned, p6);

  var totalVol = 0;
  var totalKcal = 0;
  if (r1) { totalVol += r1.vol; totalKcal += r1.kcal; }
  if (r2) { totalVol += r2.vol; totalKcal += r2.kcal; }
  if (r3) { totalVol += r3.vol; totalKcal += r3.kcal; }
  if (r4) { totalVol += r4.vol; totalKcal += r4.kcal; }
  if (r5) { totalVol += r5.grams; totalKcal += r5.kcal; }
  if (r6) { totalVol += r6.grams; totalKcal += r6.kcal; }

  var volStatus = stomachMax > 0 ? (totalVol > stomachMax ? "danger" : totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";

  function resetAll() {
    setManualWeight("");
    setFa("adulto");
    setP1(0); setP2(50); setP3(20); setP4(0); setP5(30); setP6(0);
  }

  function saveCalc() {
    if (mode === "quick") { toast.info("Cadastre o animal para salvar"); return; }
    if (!animal) { toast.error("Selecione um animal"); return; }
    setSaving(true);
    axios.post(API + "/calculate/full-diet", {
      animal_id: animal.id,
      weight_kg: animal.weight_kg,
      activity_factor: fa,
      energy_distribution: { sucedaneo_pct: p1, papa_pct: p2, leite_cabra_pct: p3, petmilk_pct: p4, racao_tamandua_pct: p5, racao_gato_pct: p6 }
    }).then(function() { toast.success("Salvo!"); }).catch(function() { toast.error("Erro"); }).finally(function() { setSaving(false); });
  }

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
                  <Input type="number" step="0.1" min="0.1" placeholder="Ex: 25.5" value={manualWeight} onChange={function(e) { setManualWeight(e.target.value); }} className="bg-muted font-mono text-lg" data-testid="weight-input" />
                </div>
              ) : (
                <Select value={animalId} onValueChange={setAnimalId}>
                  <SelectTrigger className="bg-muted"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {animals.map(function(a) { return <SelectItem key={a.id} value={a.id}>{a.name} - {a.weight_kg}kg</SelectItem>; })}
                  </SelectContent>
                </Select>
              )}
              {weight > 0 && <div className="p-4 rounded-xl bg-primary/10 border border-primary/30"><p className="text-sm text-muted-foreground">Peso:</p><p className="text-2xl font-mono font-bold text-primary">{weight} kg</p></div>}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-lg">Fator de Atividade</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div onClick={function() { setFa("adulto"); }} className={"p-3 rounded-xl cursor-pointer " + (fa === "adulto" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent")}>
                <div className="flex justify-between"><span className="font-medium">Adulto Saudável</span><span className="font-mono font-bold text-primary">FA = 1</span></div>
              </div>
              <div onClick={function() { setFa("manutencao"); }} className={"p-3 rounded-xl cursor-pointer " + (fa === "manutencao" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent")}>
                <div className="flex justify-between"><span className="font-medium">Manutenção</span><span className="font-mono font-bold text-primary">FA = 2</span></div>
              </div>
              <div onClick={function() { setFa("jovem_doente"); }} className={"p-3 rounded-xl cursor-pointer " + (fa === "jovem_doente" ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent")}>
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
                <div className="space-y-2"><div className="flex justify-between"><Label>Sucedâneo</Label><span className="font-mono text-sm">{p1}%</span></div><Slider value={[p1]} onValueChange={function(v) { setP1(v[0]); }} max={100} step={5} /></div>
                <div className="space-y-2"><div className="flex justify-between"><Label>Papa de Tamanduá</Label><span className="font-mono text-sm">{p2}%</span></div><Slider value={[p2]} onValueChange={function(v) { setP2(v[0]); }} max={100} step={5} /></div>
                <div className="space-y-2"><div className="flex justify-between"><Label>Leite de Cabra</Label><span className="font-mono text-sm">{p3}%</span></div><Slider value={[p3]} onValueChange={function(v) { setP3(v[0]); }} max={100} step={5} /></div>
                <div className="space-y-2"><div className="flex justify-between"><Label>PetMilk</Label><span className="font-mono text-sm">{p4}%</span></div><Slider value={[p4]} onValueChange={function(v) { setP4(v[0]); }} max={100} step={5} /></div>
                
                <Separator />
                <p className="text-xs text-muted-foreground font-medium">RAÇÕES (em gramas)</p>
                <div className="space-y-2"><div className="flex justify-between"><Label>Ração de Tamanduá</Label><span className="font-mono text-sm">{p5}%</span></div><Slider value={[p5]} onValueChange={function(v) { setP5(v[0]); }} max={100} step={5} /></div>
                <div className="space-y-2"><div className="flex justify-between"><Label>Ração de Gato</Label><span className="font-mono text-sm">{p6}%</span></div><Slider value={[p6]} onValueChange={function(v) { setP6(v[0]); }} max={100} step={5} /></div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {weight > 0 && ned > 0 && (
            <React.Fragment>
              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Droplets className="w-5 h-5 text-secondary" />Volume Total</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="volume-gauge"><div className={"volume-gauge-fill " + volStatus} style={{ width: Math.min(100, (totalVol / stomachMax) * 100) + "%" }} /></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Calculado:</span><span className={"font-mono font-bold " + (volStatus === "danger" ? "text-destructive" : "text-secondary")}>{totalVol.toFixed(0)} ml</span></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Máximo:</span><span className="font-mono">{stomachMax.toFixed(0)} ml</span></div>
                  {volStatus === "danger" && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Volume Alto!</AlertTitle><AlertDescription>Fracione em refeições.</AlertDescription></Alert>}
                </CardContent>
              </Card>

              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="text-lg">Quantidades por Ingrediente</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {r1 && <RecipeCard data={r1} color="#f97316" expanded={exp} setExp={setExp} />}
                  {r2 && <RecipeCard data={r2} color="#22c55e" expanded={exp} setExp={setExp} />}
                  {r3 && <RecipeCard data={r3} color="#a855f7" expanded={exp} setExp={setExp} />}
                  {r4 && <RecipeCard data={r4} color="#ec4899" expanded={exp} setExp={setExp} />}
                  {r5 && <RacaoCard data={r5} color="#eab308" />}
                  {r6 && <RacaoCard data={r6} color="#fb923c" />}
                  
                  <Separator />
                  <div className="p-3 rounded-lg bg-primary/10 border border-primary/30">
                    <p className="font-medium text-primary">Total da Dieta</p>
                    <p className="text-sm">{totalKcal.toFixed(0)} kcal • {totalVol.toFixed(0)} ml/g</p>
                  </div>
                </CardContent>
              </Card>
            </React.Fragment>
          )}

          {(weight <= 0 || ned <= 0) && (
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

function RecipeCard(props) {
  var d = props.data;
  var isOpen = props.expanded === d.id;
  
  return (
    <div className="p-3 rounded-lg" style={{ backgroundColor: props.color + "15", border: "1px solid " + props.color + "50" }}>
      <div className="flex justify-between items-center cursor-pointer" onClick={function() { props.setExp(isOpen ? "" : d.id); }}>
        <div>
          <p className="font-medium" style={{ color: props.color }}>{d.name}</p>
          <p className="text-sm">{d.kcal.toFixed(0)} kcal • <span className="font-bold">{d.vol.toFixed(0)} ml</span></p>
        </div>
        <ChevronDown className={"w-5 h-5 transition-transform " + (isOpen ? "rotate-180" : "")} />
      </div>
      {isOpen && <div className="mt-3 pt-3 border-t border-border/50 text-sm text-muted-foreground">{d.ing}</div>}
    </div>
  );
}

function RacaoCard(props) {
  var d = props.data;
  return (
    <div className="p-3 rounded-lg" style={{ backgroundColor: props.color + "15", border: "1px solid " + props.color + "50" }}>
      <p className="font-medium" style={{ color: props.color }}>{d.name}</p>
      <p className="text-sm">{d.kcal.toFixed(0)} kcal • <span className="font-bold">{d.grams.toFixed(1)} gramas</span></p>
    </div>
  );
}

export default CalculatorPage;
