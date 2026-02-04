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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Calculator, AlertTriangle, Droplets, Scale, Zap, Save, RotateCcw, PawPrint, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Base recipes with ingredients
const BASE_RECIPES = {
  sucedaneo: {
    id: "sucedaneo",
    name: "Sucedâneo",
    base_kcal: 1079,
    base_vol: 700,
    ingredients: [
      { key: "agua", name: "Água", qty: 400, unit: "ml", kcal_per: 0 },
      { key: "leite_po", name: "Leite em pó", qty: 150, unit: "g", kcal_per: 5.0 },
      { key: "creme_leite", name: "Creme de leite", qty: 50, unit: "g", kcal_per: 1.72 },
      { key: "ovo_cru", name: "Ovo cru", qty: 3, unit: "un", kcal_per: 81 },
      { key: "aminomix", name: "Aminomix", qty: 10, unit: "g", kcal_per: 0 },
    ]
  },
  papa: {
    id: "papa",
    name: "Papa de Tamanduá",
    base_kcal: 1409,
    base_vol: 1249,
    ingredients: [
      { key: "agua", name: "Água", qty: 600, unit: "ml", kcal_per: 0 },
      { key: "banana", name: "Banana", qty: 200, unit: "g", kcal_per: 0.89 },
      { key: "mamao", name: "Mamão", qty: 100, unit: "g", kcal_per: 0.43 },
      { key: "beterraba", name: "Beterraba", qty: 60, unit: "g", kcal_per: 0.43 },
      { key: "racao_tam", name: "Ração de tamanduá", qty: 150, unit: "g", kcal_per: 3.24 },
      { key: "terra_cupim", name: "Terra de cupim", qty: 30, unit: "g", kcal_per: 0 },
      { key: "coracao", name: "Coração bovino", qty: 60, unit: "g", kcal_per: 1.67 },
      { key: "ovo_cru", name: "Ovo cru", qty: 4, unit: "un", kcal_per: 81 },
      { key: "nutralife", name: "Nutralife", qty: 44, unit: "g", kcal_per: 6.0 },
      { key: "aminomix", name: "Aminomix", qty: 5, unit: "g", kcal_per: 0 },
    ]
  },
  leite_cabra: {
    id: "leite_cabra",
    name: "Leite de Cabra",
    base_kcal: 530,
    base_vol: 200,
    ingredients: [
      { key: "leite_cabra", name: "Leite de cabra (pó)", qty: 100, unit: "g", kcal_per: 5.30 },
      { key: "agua", name: "Água", qty: 100, unit: "ml", kcal_per: 0 },
    ]
  },
  petmilk: {
    id: "petmilk",
    name: "PetMilk",
    base_kcal: 527.3,
    base_vol: 200,
    ingredients: [
      { key: "petmilk", name: "PetMilk (pó)", qty: 100, unit: "g", kcal_per: 5.273 },
      { key: "agua", name: "Água", qty: 100, unit: "ml", kcal_per: 0 },
    ]
  }
};

function CalculatorPage() {
  const [mode, setMode] = useState("quick");
  const [animals, setAnimals] = useState([]);
  const [selectedAnimalId, setSelectedAnimalId] = useState("");
  const [manualWeight, setManualWeight] = useState("");
  const [activityFactor, setActivityFactor] = useState("adulto");
  const [saving, setSaving] = useState(false);
  
  // Distribution percentages
  const [pcts, setPcts] = useState({
    sucedaneo: 0,
    papa: 50,
    leite_cabra: 20,
    petmilk: 0,
    racao_tam: 30,
    racao_gato: 0
  });
  
  // Custom ingredient quantities (modifications from base)
  const [customIngredients, setCustomIngredients] = useState({});
  
  // Expanded sections
  const [expandedRecipes, setExpandedRecipes] = useState({});

  useEffect(() => {
    axios.get(`${API}/animals`).then(res => setAnimals(res.data)).catch(() => {});
  }, []);

  const selectedAnimal = animals.find(a => a.id === selectedAnimalId);
  const weight = mode === "quick" ? (parseFloat(manualWeight) || 0) : (selectedAnimal?.weight_kg || 0);
  const fa = activityFactor === "adulto" ? 1 : activityFactor === "manutencao" ? 2 : 3;
  const ned = weight > 0 ? 49 * Math.pow(weight, 0.75) * fa : 0;
  const stomachMax = 50 * weight;

  const totalPct = Object.values(pcts).reduce((a, b) => a + b, 0);

  // Calculate scaled recipe with custom ingredients
  const calcRecipe = (recipeId, targetKcal) => {
    const recipe = BASE_RECIPES[recipeId];
    if (!recipe || targetKcal <= 0) return null;
    
    const customQtys = customIngredients[recipeId] || {};
    
    // Calculate base kcal with custom quantities
    let baseKcal = 0;
    recipe.ingredients.forEach(ing => {
      const qty = customQtys[ing.key] !== undefined ? customQtys[ing.key] : ing.qty;
      if (ing.unit === "un") {
        baseKcal += qty * ing.kcal_per;
      } else {
        baseKcal += qty * ing.kcal_per;
      }
    });
    
    if (baseKcal === 0) baseKcal = recipe.base_kcal;
    const scale = targetKcal / baseKcal;
    
    const ingredients = recipe.ingredients.map(ing => {
      const baseQty = customQtys[ing.key] !== undefined ? customQtys[ing.key] : ing.qty;
      const scaledQty = baseQty * scale;
      const kcal = ing.unit === "un" ? scaledQty * ing.kcal_per : scaledQty * ing.kcal_per;
      return {
        key: ing.key,
        name: ing.name,
        qty: scaledQty,
        unit: ing.unit,
        kcal: kcal
      };
    });
    
    const totalVol = ingredients.reduce((sum, ing) => {
      if (ing.unit === "ml" || ing.unit === "g") return sum + ing.qty;
      if (ing.unit === "un") return sum + ing.qty * 50;
      return sum;
    }, 0);
    
    return {
      id: recipeId,
      name: recipe.name,
      scale: scale,
      targetKcal: targetKcal,
      totalVol: totalVol,
      ingredients: ingredients
    };
  };

  // Full diet calculation
  const diet = useMemo(() => {
    if (ned <= 0) return null;
    
    const items = [];
    let totalVol = 0;
    let totalKcal = 0;
    
    // Recipes (volume in ml)
    ["sucedaneo", "papa", "leite_cabra", "petmilk"].forEach(id => {
      if (pcts[id] > 0) {
        const targetKcal = ned * pcts[id] / 100;
        const result = calcRecipe(id, targetKcal);
        if (result) {
          items.push({ ...result, type: "recipe" });
          totalVol += result.totalVol;
          totalKcal += targetKcal;
        }
      }
    });
    
    // Rações (in grams)
    if (pcts.racao_tam > 0) {
      const kcal = ned * pcts.racao_tam / 100;
      const grams = kcal / 3.24;
      items.push({
        id: "racao_tam",
        name: "Ração de Tamanduá",
        type: "racao",
        kcal: kcal,
        grams: grams
      });
      totalVol += grams;
      totalKcal += kcal;
    }
    
    if (pcts.racao_gato > 0) {
      const kcal = ned * pcts.racao_gato / 100;
      const grams = kcal / 3.73;
      items.push({
        id: "racao_gato",
        name: "Ração de Gato",
        type: "racao",
        kcal: kcal,
        grams: grams
      });
      totalVol += grams;
      totalKcal += kcal;
    }
    
    return { items, totalVol, totalKcal };
  }, [ned, pcts, customIngredients]);

  const volStatus = diet && stomachMax > 0 ? (diet.totalVol > stomachMax ? "danger" : diet.totalVol > stomachMax * 0.8 ? "warning" : "safe") : "safe";

  const updateCustomIngredient = (recipeId, ingKey, value) => {
    setCustomIngredients(prev => ({
      ...prev,
      [recipeId]: {
        ...(prev[recipeId] || {}),
        [ingKey]: parseFloat(value) || 0
      }
    }));
  };

  const resetCustomIngredient = (recipeId, ingKey) => {
    setCustomIngredients(prev => {
      const newCustom = { ...prev };
      if (newCustom[recipeId]) {
        delete newCustom[recipeId][ingKey];
        if (Object.keys(newCustom[recipeId]).length === 0) {
          delete newCustom[recipeId];
        }
      }
      return newCustom;
    });
  };

  const resetAll = () => {
    setManualWeight("");
    setActivityFactor("adulto");
    setPcts({ sucedaneo: 0, papa: 50, leite_cabra: 20, petmilk: 0, racao_tam: 30, racao_gato: 0 });
    setCustomIngredients({});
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
        energy_distribution: {
          sucedaneo_pct: pcts.sucedaneo,
          papa_pct: pcts.papa,
          leite_cabra_pct: pcts.leite_cabra,
          petmilk_pct: pcts.petmilk,
          racao_tamandua_pct: pcts.racao_tam,
          racao_gato_pct: pcts.racao_gato
        },
        custom_recipes: customIngredients
      });
      toast.success("Salvo no histórico!");
    } catch (e) { 
      console.error(e);
      toast.error("Erro ao salvar"); 
    }
    setSaving(false);
  };

  const toggleExpanded = (id) => {
    setExpandedRecipes(prev => ({ ...prev, [id]: !prev[id] }));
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
        {/* Column 1: Weight & Activity & NED */}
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
                    {animals.map(a => <SelectItem key={a.id} value={a.id}>{a.name} - {a.weight_kg}kg</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              {weight > 0 && <div className="p-4 rounded-xl bg-primary/10 border border-primary/30"><p className="text-sm text-muted-foreground">Peso:</p><p className="text-2xl font-mono font-bold text-primary">{weight} kg</p></div>}
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-lg">Fator de Atividade</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {[{k:"adulto",l:"Adulto Saudável",v:1},{k:"manutencao",l:"Manutenção",v:2},{k:"jovem_doente",l:"Jovem / Doente",v:3}].map(a => (
                <div key={a.k} onClick={() => setActivityFactor(a.k)} className={`p-3 rounded-xl cursor-pointer ${activityFactor === a.k ? "bg-primary/20 border-2 border-primary" : "bg-muted/50 border-2 border-transparent"}`}>
                  <div className="flex justify-between"><span className="font-medium">{a.l}</span><span className="font-mono font-bold text-primary">FA = {a.v}</span></div>
                </div>
              ))}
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

        {/* Column 2: Distribution */}
        <div className="space-y-6">
          {weight > 0 && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Distribuição</CardTitle>
                <p className="text-sm text-muted-foreground">Total: <span className={totalPct !== 100 ? "text-destructive" : "text-primary"}>{totalPct}%</span></p>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-muted-foreground font-medium">RECEITAS (volume em ml)</p>
                {[{id:"sucedaneo",label:"Sucedâneo",color:"#f97316"},{id:"papa",label:"Papa de Tamanduá",color:"#22c55e"},{id:"leite_cabra",label:"Leite de Cabra",color:"#a855f7"},{id:"petmilk",label:"PetMilk",color:"#ec4899"}].map(r => (
                  <div key={r.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-sm" style={{backgroundColor:r.color}}/>
                        {r.label}
                      </Label>
                      <span className="font-mono text-sm">{pcts[r.id]}%</span>
                    </div>
                    <Slider value={[pcts[r.id]]} onValueChange={v => setPcts(p => ({...p, [r.id]: v[0]}))} max={100} step={5} />
                  </div>
                ))}
                
                <Separator />
                <p className="text-xs text-muted-foreground font-medium">RAÇÕES (quantidade em gramas)</p>
                {[{id:"racao_tam",label:"Ração de Tamanduá",color:"#eab308"},{id:"racao_gato",label:"Ração de Gato",color:"#fb923c"}].map(r => (
                  <div key={r.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-sm" style={{backgroundColor:r.color}}/>
                        {r.label}
                      </Label>
                      <span className="font-mono text-sm">{pcts[r.id]}%</span>
                    </div>
                    <Slider value={[pcts[r.id]]} onValueChange={v => setPcts(p => ({...p, [r.id]: v[0]}))} max={100} step={5} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Column 3: Results with ingredient breakdown */}
        <div className="space-y-6">
          {weight > 0 && diet && (
            <>
              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Droplets className="w-5 h-5 text-secondary" />Volume Total</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="volume-gauge"><div className={`volume-gauge-fill ${volStatus}`} style={{width:`${Math.min(100,(diet.totalVol/stomachMax)*100)}%`}}/></div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Calculado:</span>
                    <span className={`font-mono font-bold ${volStatus==="danger"?"text-destructive":"text-secondary"}`}>{diet.totalVol.toFixed(0)} ml</span>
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
                  {diet.items.map(item => (
                    <div key={item.id}>
                      {item.type === "recipe" ? (
                        <Collapsible open={expandedRecipes[item.id]} onOpenChange={() => toggleExpanded(item.id)}>
                          <div className="p-3 rounded-lg" style={{backgroundColor:`${item.id==="sucedaneo"?"#f97316":item.id==="papa"?"#22c55e":item.id==="leite_cabra"?"#a855f7":"#ec4899"}15`,border:`1px solid ${item.id==="sucedaneo"?"#f97316":item.id==="papa"?"#22c55e":item.id==="leite_cabra"?"#a855f7":"#ec4899"}30`}}>
                            <CollapsibleTrigger className="w-full">
                              <div className="flex justify-between items-center">
                                <div>
                                  <p className="font-medium text-left" style={{color:item.id==="sucedaneo"?"#f97316":item.id==="papa"?"#22c55e":item.id==="leite_cabra"?"#a855f7":"#ec4899"}}>{item.name}</p>
                                  <p className="text-sm text-left">{item.targetKcal.toFixed(0)} kcal • <span className="font-bold">{item.totalVol.toFixed(0)} ml</span></p>
                                </div>
                                {expandedRecipes[item.id] ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                              </div>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-3 pt-3 border-t border-border/50">
                              <div className="space-y-2">
                                {item.ingredients.map(ing => {
                                  const baseRecipe = BASE_RECIPES[item.id];
                                  const baseIng = baseRecipe?.ingredients.find(i => i.key === ing.key);
                                  const customVal = customIngredients[item.id]?.[ing.key];
                                  const isCustom = customVal !== undefined;
                                  
                                  return (
                                    <div key={ing.key} className="flex items-center gap-2 text-sm">
                                      <span className="flex-1">{ing.name}</span>
                                      <Input
                                        type="number"
                                        step={ing.unit === "un" ? 1 : 0.1}
                                        className="w-20 h-8 text-xs bg-muted"
                                        value={isCustom ? customVal : (baseIng?.qty || 0)}
                                        onChange={e => updateCustomIngredient(item.id, ing.key, e.target.value)}
                                      />
                                      <span className="text-muted-foreground w-8">{ing.unit}</span>
                                      <span className="font-mono text-xs w-16 text-right">→ {ing.qty.toFixed(1)} {ing.unit}</span>
                                      {isCustom && (
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => resetCustomIngredient(item.id, ing.key)}>×</Button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </CollapsibleContent>
                          </div>
                        </Collapsible>
                      ) : (
                        <div className="p-3 rounded-lg" style={{backgroundColor:`${item.id==="racao_tam"?"#eab308":"#fb923c"}15`,border:`1px solid ${item.id==="racao_tam"?"#eab308":"#fb923c"}30`}}>
                          <p className="font-medium" style={{color:item.id==="racao_tam"?"#eab308":"#fb923c"}}>{item.name}</p>
                          <p className="text-sm">{item.kcal.toFixed(0)} kcal • <span className="font-bold">{item.grams.toFixed(1)} gramas</span></p>
                        </div>
                      )}
                    </div>
                  ))}
                  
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

export default CalculatorPage;
