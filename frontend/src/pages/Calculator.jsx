import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

var API = process.env.REACT_APP_BACKEND_URL + "/api";

// Receitas padrão (serão sobrescritas pelo localStorage)
var defaultRecipes = {
  sucedaneo: {
    id: "sucedaneo",
    name: "Sucedâneo",
    color: "#f97316",
    ingredients: [
      { key: "agua", name: "Água", quantity: 400, unit: "ml", kcal_per_unit: 0 },
      { key: "leite_po", name: "Leite em pó", quantity: 150, unit: "g", kcal_per_unit: 5.0 },
      { key: "creme_leite", name: "Creme de leite", quantity: 50, unit: "g", kcal_per_unit: 1.72 },
      { key: "ovo_cru", name: "Ovo cru", quantity: 3, unit: "un", kcal_per_unit: 81 },
      { key: "aminomix", name: "Aminomix", quantity: 10, unit: "g", kcal_per_unit: 0 }
    ]
  },
  papa_tamandua: {
    id: "papa_tamandua",
    name: "Papa de Tamanduá",
    color: "#22c55e",
    ingredients: [
      { key: "agua", name: "Água", quantity: 600, unit: "ml", kcal_per_unit: 0 },
      { key: "banana", name: "Banana", quantity: 200, unit: "g", kcal_per_unit: 0.89 },
      { key: "mamao", name: "Mamão", quantity: 100, unit: "g", kcal_per_unit: 0.43 },
      { key: "beterraba", name: "Beterraba", quantity: 60, unit: "g", kcal_per_unit: 0.43 },
      { key: "racao_tamandua", name: "Ração de tamanduá", quantity: 150, unit: "g", kcal_per_unit: 3.24 },
      { key: "terra_cupim", name: "Terra de cupim", quantity: 30, unit: "g", kcal_per_unit: 0 },
      { key: "coracao_bovino", name: "Coração bovino", quantity: 60, unit: "g", kcal_per_unit: 1.67 },
      { key: "ovo_cru", name: "Ovo cru", quantity: 4, unit: "un", kcal_per_unit: 81 },
      { key: "nutralife", name: "Nutralife", quantity: 44, unit: "g", kcal_per_unit: 6.0 },
      { key: "aminomix", name: "Aminomix", quantity: 5, unit: "g", kcal_per_unit: 0 }
    ]
  },
  leite_cabra: {
    id: "leite_cabra",
    name: "Leite de Cabra",
    color: "#a855f7",
    ingredients: [
      { key: "leite_cabra_po", name: "Leite de cabra (pó)", quantity: 100, unit: "g", kcal_per_unit: 5.30 },
      { key: "agua", name: "Água", quantity: 100, unit: "ml", kcal_per_unit: 0 }
    ]
  },
  petmilk: {
    id: "petmilk",
    name: "PetMilk",
    color: "#ec4899",
    ingredients: [
      { key: "petmilk_po", name: "PetMilk (pó)", quantity: 100, unit: "g", kcal_per_unit: 5.273 },
      { key: "agua", name: "Água", quantity: 100, unit: "ml", kcal_per_unit: 0 }
    ]
  }
};

function deepCopy(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Carregar receitas do localStorage
function loadRecipes() {
  try {
    var saved = localStorage.getItem("tamandua_recipes");
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {}
  return deepCopy(defaultRecipes);
}

// Calcular totais de uma receita base
function calcRecipeBaseTotals(recipe) {
  var totalKcal = 0;
  var totalVolume = 0;
  
  recipe.ingredients.forEach(function(ing) {
    if (ing.unit === "un") {
      totalKcal += ing.quantity * ing.kcal_per_unit;
      totalVolume += ing.quantity * 50;
    } else {
      totalKcal += ing.quantity * ing.kcal_per_unit;
      totalVolume += ing.quantity;
    }
  });
  
  return { totalKcal: totalKcal, totalVolume: totalVolume };
}

function CalculatorPage() {
  var [mode, setMode] = useState("quick");
  var [animals, setAnimals] = useState([]);
  var [animalId, setAnimalId] = useState("");
  var [manualWeight, setManualWeight] = useState("");
  var [fa, setFa] = useState("adulto");
  var [saving, setSaving] = useState(false);
  
  // Percentuais de distribuição
  var [p1, setP1] = useState(0);   // Sucedâneo
  var [p2, setP2] = useState(50);  // Papa
  var [p3, setP3] = useState(20);  // Leite de Cabra
  var [p4, setP4] = useState(0);   // PetMilk
  var [p5, setP5] = useState(30);  // Ração Tamanduá
  var [p6, setP6] = useState(0);   // Ração Gato
  
  var [recipes, setRecipes] = useState(loadRecipes());
  var [expanded, setExpanded] = useState("");

  useEffect(function() {
    axios.get(API + "/animals").then(function(r) { setAnimals(r.data); }).catch(function() {});
    
    // Recarregar receitas do localStorage
    setRecipes(loadRecipes());
  }, []);

  var animal = animals.find(function(a) { return a.id === animalId; });
  var weight = mode === "quick" ? (parseFloat(manualWeight) || 0) : (animal ? animal.weight_kg : 0);
  var faVal = fa === "adulto" ? 1 : fa === "manutencao" ? 2 : 3;
  var ned = weight > 0 ? 49 * Math.pow(weight, 0.75) * faVal : 0;
  var stomachMax = 50 * weight;
  var totalPct = p1 + p2 + p3 + p4 + p5 + p6;

  // Calcular receita escalada
  function calcScaledRecipe(recipeKey, pct) {
    if (pct <= 0 || ned <= 0) return null;
    var recipe = recipes[recipeKey];
    if (!recipe) return null;
    
    var targetKcal = ned * pct / 100;
    var baseTotals = calcRecipeBaseTotals(recipe);
    
    if (baseTotals.totalKcal === 0) return null;
    
    var scale = targetKcal / baseTotals.totalKcal;
    var totalVol = 0;
    var scaledIngs = [];
    
    recipe.ingredients.forEach(function(ing) {
      var scaledQty = ing.quantity * scale;
      var kcal = ing.unit === "un" ? scaledQty * ing.kcal_per_unit : scaledQty * ing.kcal_per_unit;
      scaledIngs.push({ 
        name: ing.name, 
        qty: scaledQty, 
        unit: ing.unit, 
        kcal: kcal,
        key: ing.key
      });
      
      if (ing.unit === "ml" || ing.unit === "g") {
        totalVol += scaledQty;
      } else if (ing.unit === "un") {
        totalVol += scaledQty * 50;
      }
    });
    
    return { 
      id: recipeKey, 
      name: recipe.name, 
      color: recipe.color,
      kcal: targetKcal, 
      vol: totalVol, 
      scale: scale, 
      ingredients: scaledIngs 
    };
  }

  var r1 = calcScaledRecipe("sucedaneo", p1);
  var r2 = calcScaledRecipe("papa_tamandua", p2);
  var r3 = calcScaledRecipe("leite_cabra", p3);
  var r4 = calcScaledRecipe("petmilk", p4);
  
  // Rações (em gramas)
  var r5 = null;
  if (p5 > 0 && ned > 0) {
    var kcal5 = ned * p5 / 100;
    r5 = { id: "racao_tamandua", name: "Ração de Tamanduá", color: "#eab308", kcal: kcal5, grams: kcal5 / 3.24 };
  }
  
  var r6 = null;
  if (p6 > 0 && ned > 0) {
    var kcal6 = ned * p6 / 100;
    r6 = { id: "racao_gato", name: "Ração de Gato", color: "#fb923c", kcal: kcal6, grams: kcal6 / 3.73 };
  }

  // Totais
  var totalVolReceitas = 0;
  var totalKcal = 0;
  var totalGramsRacoes = 0;
  
  if (r1) { totalVolReceitas += r1.vol; totalKcal += r1.kcal; }
  if (r2) { totalVolReceitas += r2.vol; totalKcal += r2.kcal; }
  if (r3) { totalVolReceitas += r3.vol; totalKcal += r3.kcal; }
  if (r4) { totalVolReceitas += r4.vol; totalKcal += r4.kcal; }
  if (r5) { totalGramsRacoes += r5.grams; totalKcal += r5.kcal; }
  if (r6) { totalGramsRacoes += r6.grams; totalKcal += r6.kcal; }
  
  var totalVol = totalVolReceitas + totalGramsRacoes;
  var volStatus = stomachMax > 0 ? (totalVol > stomachMax ? "danger" : totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";

  function resetAll() {
    setManualWeight("");
    setFa("adulto");
    setP1(0); setP2(50); setP3(20); setP4(0); setP5(30); setP6(0);
    setRecipes(loadRecipes());
  }

  function saveCalc() {
    if (mode === "quick") { toast.info("Cadastre o animal para salvar"); return; }
    if (!animal) { toast.error("Selecione um animal"); return; }
    setSaving(true);
    
    // Preparar dados para salvar
    var dietBreakdown = {
      receitas: [],
      racoes: []
    };
    
    if (r1) dietBreakdown.receitas.push({ nome: r1.name, volume_ml: r1.vol, kcal: r1.kcal });
    if (r2) dietBreakdown.receitas.push({ nome: r2.name, volume_ml: r2.vol, kcal: r2.kcal });
    if (r3) dietBreakdown.receitas.push({ nome: r3.name, volume_ml: r3.vol, kcal: r3.kcal });
    if (r4) dietBreakdown.receitas.push({ nome: r4.name, volume_ml: r4.vol, kcal: r4.kcal });
    if (r5) dietBreakdown.racoes.push({ nome: r5.name, gramas: r5.grams, kcal: r5.kcal });
    if (r6) dietBreakdown.racoes.push({ nome: r6.name, gramas: r6.grams, kcal: r6.kcal });
    
    axios.post(API + "/calculate/full-diet", {
      animal_id: animal.id,
      weight_kg: animal.weight_kg,
      activity_factor: fa,
      energy_distribution: { 
        sucedaneo_pct: p1, 
        papa_pct: p2, 
        leite_cabra_pct: p3, 
        petmilk_pct: p4, 
        racao_tamandua_pct: p5, 
        racao_gato_pct: p6 
      },
      diet_breakdown: dietBreakdown
    }).then(function() { 
      toast.success("Cálculo salvo no histórico!"); 
    }).catch(function() { 
      toast.error("Erro ao salvar"); 
    }).finally(function() { 
      setSaving(false); 
    });
  }

  function toggleExpand(id) {
    setExpanded(expanded === id ? "" : id);
  }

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
        {/* Coluna 1: Peso e FA */}
        <div className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Scale className="w-5 h-5 text-primary" />
                {mode === "quick" ? "Peso" : "Animal"}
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
                    onChange={function(e) { setManualWeight(e.target.value); }} 
                    className="bg-muted font-mono text-lg" 
                    data-testid="weight-input" 
                  />
                </div>
              ) : (
                <Select value={animalId} onValueChange={setAnimalId}>
                  <SelectTrigger className="bg-muted">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {animals.map(function(a) { 
                      return <SelectItem key={a.id} value={a.id}>{a.name} - {a.weight_kg}kg</SelectItem>; 
                    })}
                  </SelectContent>
                </Select>
              )}
              {weight > 0 && (
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <p className="text-sm text-muted-foreground">Peso:</p>
                  <p className="text-2xl font-mono font-bold text-primary">{weight} kg</p>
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
                { key: "adulto", label: "Adulto Saudável", value: 1 },
                { key: "manutencao", label: "Manutenção", value: 2 },
                { key: "jovem_doente", label: "Jovem / Doente", value: 3 }
              ].map(function(item) {
                return (
                  <div 
                    key={item.key}
                    onClick={function() { setFa(item.key); }} 
                    className={"p-3 rounded-xl cursor-pointer " + (fa === item.key ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent")}
                  >
                    <div className="flex justify-between">
                      <span className="font-medium">{item.label}</span>
                      <span className="font-mono font-bold text-primary">FA = {item.value}</span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {weight > 0 && (
            <Card className="bg-card border-border glow-orange">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" />NED
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center py-4">
                <p className="text-5xl font-mono font-bold text-primary">{ned.toFixed(0)}</p>
                <p className="text-muted-foreground mt-2">kcal/dia</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Coluna 2: Distribuição */}
        <div className="space-y-6">
          {weight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Distribuição</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Total: <span className={totalPct !== 100 ? "text-destructive" : "text-primary"}>{totalPct}%</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-muted-foreground font-medium">RECEITAS (resultado em ml)</p>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#f97316" }}></div>
                      Sucedâneo
                    </Label>
                    <span className="font-mono text-sm">{p1}%</span>
                  </div>
                  <Slider value={[p1]} onValueChange={function(v) { setP1(v[0]); }} max={100} step={5} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#22c55e" }}></div>
                      Papa de Tamanduá
                    </Label>
                    <span className="font-mono text-sm">{p2}%</span>
                  </div>
                  <Slider value={[p2]} onValueChange={function(v) { setP2(v[0]); }} max={100} step={5} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#a855f7" }}></div>
                      Leite de Cabra
                    </Label>
                    <span className="font-mono text-sm">{p3}%</span>
                  </div>
                  <Slider value={[p3]} onValueChange={function(v) { setP3(v[0]); }} max={100} step={5} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#ec4899" }}></div>
                      PetMilk
                    </Label>
                    <span className="font-mono text-sm">{p4}%</span>
                  </div>
                  <Slider value={[p4]} onValueChange={function(v) { setP4(v[0]); }} max={100} step={5} />
                </div>
                
                <Separator />
                <p className="text-xs text-muted-foreground font-medium">RAÇÕES (resultado em gramas)</p>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#eab308" }}></div>
                      Ração de Tamanduá
                    </Label>
                    <span className="font-mono text-sm">{p5}%</span>
                  </div>
                  <Slider value={[p5]} onValueChange={function(v) { setP5(v[0]); }} max={100} step={5} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#fb923c" }}></div>
                      Ração de Gato
                    </Label>
                    <span className="font-mono text-sm">{p6}%</span>
                  </div>
                  <Slider value={[p6]} onValueChange={function(v) { setP6(v[0]); }} max={100} step={5} />
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Coluna 3: Resultados */}
        <div className="space-y-6">
          {weight > 0 && ned > 0 && (
            <React.Fragment>
              {/* Volume Total */}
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
                      style={{ width: Math.min(100, (totalVol / stomachMax) * 100) + "%" }} 
                    />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Calculado:</span>
                    <span className={"font-mono font-bold " + (volStatus === "danger" ? "text-destructive" : "text-secondary")}>
                      {totalVol.toFixed(0)} ml/g
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Máximo:</span>
                    <span className="font-mono">{stomachMax.toFixed(0)} ml</span>
                  </div>
                  {volStatus === "danger" && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Volume Alto!</AlertTitle>
                      <AlertDescription>Fracione em refeições.</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>

              {/* Resumo do Trato */}
              <Card className="bg-card border-border border-primary/30">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Scale className="w-5 h-5 text-primary" />
                    Trato Final
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Receitas em ml */}
                  {(r1 || r2 || r3 || r4) && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground font-medium">VOLUME (ml)</p>
                      {r1 && (
                        <div className="flex justify-between items-center p-2 rounded-lg" style={{ backgroundColor: r1.color + "15" }}>
                          <span style={{ color: r1.color }}>{r1.name}</span>
                          <span className="font-mono font-bold">{r1.vol.toFixed(0)} ml</span>
                        </div>
                      )}
                      {r2 && (
                        <div className="flex justify-between items-center p-2 rounded-lg" style={{ backgroundColor: r2.color + "15" }}>
                          <span style={{ color: r2.color }}>{r2.name}</span>
                          <span className="font-mono font-bold">{r2.vol.toFixed(0)} ml</span>
                        </div>
                      )}
                      {r3 && (
                        <div className="flex justify-between items-center p-2 rounded-lg" style={{ backgroundColor: r3.color + "15" }}>
                          <span style={{ color: r3.color }}>{r3.name}</span>
                          <span className="font-mono font-bold">{r3.vol.toFixed(0)} ml</span>
                        </div>
                      )}
                      {r4 && (
                        <div className="flex justify-between items-center p-2 rounded-lg" style={{ backgroundColor: r4.color + "15" }}>
                          <span style={{ color: r4.color }}>{r4.name}</span>
                          <span className="font-mono font-bold">{r4.vol.toFixed(0)} ml</span>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Rações em gramas */}
                  {(r5 || r6) && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground font-medium">PESO (gramas)</p>
                      {r5 && (
                        <div className="flex justify-between items-center p-2 rounded-lg" style={{ backgroundColor: r5.color + "15" }}>
                          <span style={{ color: r5.color }}>{r5.name}</span>
                          <span className="font-mono font-bold">{r5.grams.toFixed(1)} g</span>
                        </div>
                      )}
                      {r6 && (
                        <div className="flex justify-between items-center p-2 rounded-lg" style={{ backgroundColor: r6.color + "15" }}>
                          <span style={{ color: r6.color }}>{r6.name}</span>
                          <span className="font-mono font-bold">{r6.grams.toFixed(1)} g</span>
                        </div>
                      )}
                    </div>
                  )}
                  
                  <Separator />
                  
                  {/* Total */}
                  <div className="p-3 rounded-lg bg-primary/10 border border-primary/30">
                    <p className="font-medium text-primary">Total da Dieta</p>
                    <div className="flex gap-4 mt-1 text-sm">
                      <span><strong>{totalKcal.toFixed(0)}</strong> kcal</span>
                      {totalVolReceitas > 0 && <span><strong>{totalVolReceitas.toFixed(0)}</strong> ml</span>}
                      {totalGramsRacoes > 0 && <span><strong>{totalGramsRacoes.toFixed(1)}</strong> g</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Detalhes por Receita */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg">Detalhes dos Ingredientes</CardTitle>
                  <p className="text-xs text-muted-foreground">Clique para expandir cada receita</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {r1 && <RecipeDetail r={r1} expanded={expanded} toggleExpand={toggleExpand} />}
                  {r2 && <RecipeDetail r={r2} expanded={expanded} toggleExpand={toggleExpand} />}
                  {r3 && <RecipeDetail r={r3} expanded={expanded} toggleExpand={toggleExpand} />}
                  {r4 && <RecipeDetail r={r4} expanded={expanded} toggleExpand={toggleExpand} />}
                </CardContent>
              </Card>
            </React.Fragment>
          )}

          {(weight <= 0 || ned <= 0) && (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center">
                <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-medium mb-2">Configure a dieta</h3>
                <p className="text-sm text-muted-foreground">
                  {weight <= 0 ? "Insira o peso para começar" : "Ajuste a distribuição"}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// Componente de detalhe da receita
function RecipeDetail(props) {
  var r = props.r;
  var isExpanded = props.expanded === r.id;
  
  return (
    <div className="p-3 rounded-lg" style={{ backgroundColor: r.color + "15", border: "1px solid " + r.color + "50" }}>
      <div 
        className="flex justify-between items-center cursor-pointer" 
        onClick={function() { props.toggleExpand(r.id); }}
      >
        <div>
          <p className="font-medium" style={{ color: r.color }}>{r.name}</p>
          <p className="text-sm">{r.kcal.toFixed(0)} kcal • <span className="font-bold">{r.vol.toFixed(0)} ml</span></p>
        </div>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </Button>
      </div>
      
      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-border/50 space-y-1">
          {r.ingredients.map(function(ing, idx) {
            return (
              <div key={idx} className="flex justify-between text-sm">
                <span>{ing.name}</span>
                <span className="font-mono">{ing.qty.toFixed(1)} {ing.unit}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CalculatorPage;
