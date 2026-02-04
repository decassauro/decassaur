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
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint, ChevronDown, ChevronUp, Edit3 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

var API = process.env.REACT_APP_BACKEND_URL + "/api";

// Receitas base editáveis
var defaultRecipes = {
  sucedaneo: {
    name: "Sucedâneo",
    baseKcal: 1079,
    baseVol: 700,
    ingredients: [
      { key: "agua", name: "Água", qty: 400, unit: "ml", kcalPer: 0 },
      { key: "leite_po", name: "Leite em pó", qty: 150, unit: "g", kcalPer: 5.0 },
      { key: "creme", name: "Creme de leite", qty: 50, unit: "g", kcalPer: 1.72 },
      { key: "ovo", name: "Ovo cru", qty: 3, unit: "un", kcalPer: 81 },
      { key: "aminomix", name: "Aminomix", qty: 10, unit: "g", kcalPer: 0 }
    ]
  },
  papa: {
    name: "Papa de Tamanduá",
    baseKcal: 1409,
    baseVol: 1249,
    ingredients: [
      { key: "agua", name: "Água", qty: 600, unit: "ml", kcalPer: 0 },
      { key: "banana", name: "Banana", qty: 200, unit: "g", kcalPer: 0.89 },
      { key: "mamao", name: "Mamão", qty: 100, unit: "g", kcalPer: 0.43 },
      { key: "beterraba", name: "Beterraba", qty: 60, unit: "g", kcalPer: 0.43 },
      { key: "racao", name: "Ração de tamanduá", qty: 150, unit: "g", kcalPer: 3.24 },
      { key: "terra", name: "Terra de cupim", qty: 30, unit: "g", kcalPer: 0 },
      { key: "coracao", name: "Coração bovino", qty: 60, unit: "g", kcalPer: 1.67 },
      { key: "ovo", name: "Ovo cru", qty: 4, unit: "un", kcalPer: 81 },
      { key: "nutralife", name: "Nutralife", qty: 44, unit: "g", kcalPer: 6.0 },
      { key: "aminomix", name: "Aminomix", qty: 5, unit: "g", kcalPer: 0 }
    ]
  },
  leite_cabra: {
    name: "Leite de Cabra",
    baseKcal: 530,
    baseVol: 200,
    ingredients: [
      { key: "leite", name: "Leite de cabra (pó)", qty: 100, unit: "g", kcalPer: 5.30 },
      { key: "agua", name: "Água", qty: 100, unit: "ml", kcalPer: 0 }
    ]
  },
  petmilk: {
    name: "PetMilk",
    baseKcal: 527,
    baseVol: 200,
    ingredients: [
      { key: "petmilk", name: "PetMilk (pó)", qty: 100, unit: "g", kcalPer: 5.27 },
      { key: "agua", name: "Água", qty: 100, unit: "ml", kcalPer: 0 }
    ]
  }
};

function deepCopy(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function CalculatorPage() {
  var [mode, setMode] = useState("quick");
  var [animals, setAnimals] = useState([]);
  var [animalId, setAnimalId] = useState("");
  var [manualWeight, setManualWeight] = useState("");
  var [fa, setFa] = useState("adulto");
  var [saving, setSaving] = useState(false);
  
  var [p1, setP1] = useState(0);
  var [p2, setP2] = useState(50);
  var [p3, setP3] = useState(20);
  var [p4, setP4] = useState(0);
  var [p5, setP5] = useState(30);
  var [p6, setP6] = useState(0);
  
  var [recipes, setRecipes] = useState(deepCopy(defaultRecipes));
  var [expanded, setExpanded] = useState("");
  var [editing, setEditing] = useState("");

  useEffect(function() {
    axios.get(API + "/animals").then(function(r) { setAnimals(r.data); }).catch(function() {});
  }, []);

  var animal = animals.find(function(a) { return a.id === animalId; });
  var weight = mode === "quick" ? (parseFloat(manualWeight) || 0) : (animal ? animal.weight_kg : 0);
  var faVal = fa === "adulto" ? 1 : fa === "manutencao" ? 2 : 3;
  var ned = weight > 0 ? 49 * Math.pow(weight, 0.75) * faVal : 0;
  var stomachMax = 50 * weight;
  var totalPct = p1 + p2 + p3 + p4 + p5 + p6;

  function calcRecipe(recipeKey, pct) {
    if (pct <= 0 || ned <= 0) return null;
    var recipe = recipes[recipeKey];
    var targetKcal = ned * pct / 100;
    
    var totalBaseKcal = 0;
    recipe.ingredients.forEach(function(ing) {
      if (ing.unit === "un") {
        totalBaseKcal += ing.qty * ing.kcalPer;
      } else {
        totalBaseKcal += ing.qty * ing.kcalPer;
      }
    });
    if (totalBaseKcal === 0) totalBaseKcal = recipe.baseKcal;
    
    var scale = targetKcal / totalBaseKcal;
    var totalVol = 0;
    var scaledIngs = [];
    
    recipe.ingredients.forEach(function(ing) {
      var scaledQty = ing.qty * scale;
      var kcal = ing.unit === "un" ? scaledQty * ing.kcalPer : scaledQty * ing.kcalPer;
      scaledIngs.push({ name: ing.name, qty: scaledQty, unit: ing.unit, kcal: kcal });
      if (ing.unit === "ml" || ing.unit === "g") {
        totalVol += scaledQty;
      } else if (ing.unit === "un") {
        totalVol += scaledQty * 50;
      }
    });
    
    return { id: recipeKey, name: recipe.name, kcal: targetKcal, vol: totalVol, scale: scale, ingredients: scaledIngs };
  }

  var r1 = calcRecipe("sucedaneo", p1);
  var r2 = calcRecipe("papa", p2);
  var r3 = calcRecipe("leite_cabra", p3);
  var r4 = calcRecipe("petmilk", p4);
  
  var r5 = null;
  if (p5 > 0 && ned > 0) {
    var kcal5 = ned * p5 / 100;
    r5 = { id: "racao_tam", name: "Ração de Tamanduá", kcal: kcal5, grams: kcal5 / 3.24 };
  }
  
  var r6 = null;
  if (p6 > 0 && ned > 0) {
    var kcal6 = ned * p6 / 100;
    r6 = { id: "racao_gato", name: "Ração de Gato", kcal: kcal6, grams: kcal6 / 3.73 };
  }

  var totalVol = 0;
  var totalKcal = 0;
  if (r1) { totalVol += r1.vol; totalKcal += r1.kcal; }
  if (r2) { totalVol += r2.vol; totalKcal += r2.kcal; }
  if (r3) { totalVol += r3.vol; totalKcal += r3.kcal; }
  if (r4) { totalVol += r4.vol; totalKcal += r4.kcal; }
  if (r5) { totalVol += r5.grams; totalKcal += r5.kcal; }
  if (r6) { totalVol += r6.grams; totalKcal += r6.kcal; }

  var volStatus = stomachMax > 0 ? (totalVol > stomachMax ? "danger" : totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";

  function updateIngredient(recipeKey, ingIndex, field, value) {
    var newRecipes = deepCopy(recipes);
    if (field === "qty") {
      newRecipes[recipeKey].ingredients[ingIndex].qty = parseFloat(value) || 0;
    } else if (field === "name") {
      newRecipes[recipeKey].ingredients[ingIndex].name = value;
    } else if (field === "kcalPer") {
      newRecipes[recipeKey].ingredients[ingIndex].kcalPer = parseFloat(value) || 0;
    }
    setRecipes(newRecipes);
  }

  function resetRecipe(recipeKey) {
    var newRecipes = deepCopy(recipes);
    newRecipes[recipeKey] = deepCopy(defaultRecipes[recipeKey]);
    setRecipes(newRecipes);
  }

  function resetAll() {
    setManualWeight("");
    setFa("adulto");
    setP1(0); setP2(50); setP3(20); setP4(0); setP5(30); setP6(0);
    setRecipes(deepCopy(defaultRecipes));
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

  function toggleExpand(id) {
    setExpanded(expanded === id ? "" : id);
  }

  function toggleEdit(id) {
    setEditing(editing === id ? "" : id);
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
        {/* Coluna 1: Peso e FA */}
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

        {/* Coluna 2: Distribuição */}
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

        {/* Coluna 3: Resultados */}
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
                <CardHeader><CardTitle className="text-lg">Quantidades por Ingrediente</CardTitle><p className="text-xs text-muted-foreground">Clique em Editar para modificar ingredientes base</p></CardHeader>
                <CardContent className="space-y-3">
                  <RecipeCard r={r1} recipes={recipes} recipeKey="sucedaneo" color="#f97316" expanded={expanded} toggleExpand={toggleExpand} editing={editing} toggleEdit={toggleEdit} updateIngredient={updateIngredient} resetRecipe={resetRecipe} />
                  <RecipeCard r={r2} recipes={recipes} recipeKey="papa" color="#22c55e" expanded={expanded} toggleExpand={toggleExpand} editing={editing} toggleEdit={toggleEdit} updateIngredient={updateIngredient} resetRecipe={resetRecipe} />
                  <RecipeCard r={r3} recipes={recipes} recipeKey="leite_cabra" color="#a855f7" expanded={expanded} toggleExpand={toggleExpand} editing={editing} toggleEdit={toggleEdit} updateIngredient={updateIngredient} resetRecipe={resetRecipe} />
                  <RecipeCard r={r4} recipes={recipes} recipeKey="petmilk" color="#ec4899" expanded={expanded} toggleExpand={toggleExpand} editing={editing} toggleEdit={toggleEdit} updateIngredient={updateIngredient} resetRecipe={resetRecipe} />
                  
                  {r5 && <RacaoCard r={r5} color="#eab308" />}
                  {r6 && <RacaoCard r={r6} color="#fb923c" />}
                  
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
  var r = props.r;
  if (!r) return null;
  
  var isExpanded = props.expanded === r.id;
  var isEditing = props.editing === r.id;
  var recipe = props.recipes[props.recipeKey];
  
  return (
    <div className="p-3 rounded-lg" style={{ backgroundColor: props.color + "15", border: "1px solid " + props.color + "50" }}>
      <div className="flex justify-between items-center">
        <div className="cursor-pointer flex-1" onClick={function() { props.toggleExpand(r.id); }}>
          <p className="font-medium" style={{ color: props.color }}>{r.name}</p>
          <p className="text-sm">{r.kcal.toFixed(0)} kcal • <span className="font-bold">{r.vol.toFixed(0)} ml</span></p>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={function() { props.toggleEdit(r.id); }}>
            <Edit3 className={"w-4 h-4 " + (isEditing ? "text-primary" : "")} />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={function() { props.toggleExpand(r.id); }}>
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </div>
      </div>
      
      {isExpanded && !isEditing && (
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
      
      {isEditing && (
        <div className="mt-3 pt-3 border-t border-border/50 space-y-2">
          <p className="text-xs text-muted-foreground mb-2">Editar quantidades base da receita:</p>
          {recipe.ingredients.map(function(ing, idx) {
            return (
              <div key={idx} className="flex items-center gap-2">
                <Input 
                  className="flex-1 h-8 text-sm bg-muted" 
                  value={ing.name} 
                  onChange={function(e) { props.updateIngredient(props.recipeKey, idx, "name", e.target.value); }}
                />
                <Input 
                  type="number" 
                  className="w-20 h-8 text-sm bg-muted font-mono" 
                  value={ing.qty} 
                  onChange={function(e) { props.updateIngredient(props.recipeKey, idx, "qty", e.target.value); }}
                />
                <span className="text-xs text-muted-foreground w-8">{ing.unit}</span>
              </div>
            );
          })}
          <div className="flex gap-2 mt-2">
            <Button variant="outline" size="sm" onClick={function() { props.resetRecipe(props.recipeKey); }}>Restaurar Padrão</Button>
            <Button size="sm" onClick={function() { props.toggleEdit(r.id); }}>Fechar</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function RacaoCard(props) {
  var r = props.r;
  return (
    <div className="p-3 rounded-lg" style={{ backgroundColor: props.color + "15", border: "1px solid " + props.color + "50" }}>
      <p className="font-medium" style={{ color: props.color }}>{r.name}</p>
      <p className="text-sm">{r.kcal.toFixed(0)} kcal • <span className="font-bold">{r.grams.toFixed(1)} gramas</span></p>
    </div>
  );
}

export default CalculatorPage;
