import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Utensils, Scale, Zap, Droplets, Calculator, Save, RotateCcw, Edit3, Check, Milk } from "lucide-react";
import { toast } from "sonner";

// Receitas padrão
var DEFAULT_RECIPES = {
  sucedaneo: {
    id: "sucedaneo",
    name: "Sucedâneo",
    total_kcal: 1079,
    volume_ml: 700,
    description: "Fórmula láctea para filhotes e animais em recuperação",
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
    total_kcal: 1409,
    volume_ml: 1249,
    description: "Dieta completa para tamanduás adultos",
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
    total_kcal: 530,
    volume_ml: 200,
    description: "Leite de cabra em pó diluído",
    color: "#a855f7",
    ingredients: [
      { key: "leite_cabra_po", name: "Leite de cabra (pó)", quantity: 100, unit: "g", kcal_per_unit: 5.30 },
      { key: "agua", name: "Água", quantity: 100, unit: "ml", kcal_per_unit: 0 }
    ]
  },
  petmilk: {
    id: "petmilk",
    name: "PetMilk",
    total_kcal: 527.3,
    volume_ml: 200,
    description: "PetMilk em pó diluído",
    color: "#ec4899",
    ingredients: [
      { key: "petmilk_po", name: "PetMilk (pó)", quantity: 100, unit: "g", kcal_per_unit: 5.273 },
      { key: "agua", name: "Água", quantity: 100, unit: "ml", kcal_per_unit: 0 }
    ]
  }
};

var INGREDIENTS_INFO = [
  { name: "Ração de Tamanduá", kcal_per_100g: 324, kcal_per_g: 3.24 },
  { name: "Ração de Gato", kcal_per_100g: 373, kcal_per_g: 3.73 },
  { name: "Leite de Cabra (pó)", kcal_per_100g: 530, kcal_per_g: 5.30 },
  { name: "PetMilk (pó)", kcal_per_100g: 527.3, kcal_per_g: 5.27 },
  { name: "Leite em pó", kcal_per_100g: 500, kcal_per_g: 5.0 },
  { name: "Creme de leite", kcal_per_100g: 172, kcal_per_g: 1.72 },
  { name: "Ovo cru", kcal_per_unit: 81, unit: "unidade" },
  { name: "Banana", kcal_per_100g: 89, kcal_per_g: 0.89 },
  { name: "Mamão", kcal_per_100g: 43, kcal_per_g: 0.43 },
  { name: "Nutralife", kcal_per_100g: 600, kcal_per_g: 6.0 },
  { name: "Coração bovino", kcal_per_100g: 167, kcal_per_g: 1.67 },
];

function deepCopy(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Calcular totais de uma receita
function calcRecipeTotals(recipe) {
  var totalKcal = 0;
  var totalVolume = 0;
  
  recipe.ingredients.forEach(function(ing) {
    if (ing.unit === "un") {
      totalKcal += ing.quantity * ing.kcal_per_unit;
      totalVolume += ing.quantity * 50; // 50ml por ovo
    } else {
      totalKcal += ing.quantity * ing.kcal_per_unit;
      totalVolume += ing.quantity;
    }
  });
  
  return { totalKcal: totalKcal, totalVolume: totalVolume };
}

// Componente de Card de Receita Editável
function EditableRecipeCard(props) {
  var recipe = props.recipe;
  var onUpdate = props.onUpdate;
  var onReset = props.onReset;
  var scaleFactor = props.scaleFactor;
  var onScaleChange = props.onScaleChange;
  
  var [isEditing, setIsEditing] = useState(false);
  var [editedRecipe, setEditedRecipe] = useState(deepCopy(recipe));
  
  var totals = calcRecipeTotals(recipe);
  var scaledTotals = { totalKcal: totals.totalKcal * scaleFactor, totalVolume: totals.totalVolume * scaleFactor };
  
  function handleIngredientChange(index, field, value) {
    var newRecipe = deepCopy(editedRecipe);
    if (field === "quantity") {
      newRecipe.ingredients[index].quantity = parseFloat(value) || 0;
    } else if (field === "name") {
      newRecipe.ingredients[index].name = value;
    } else if (field === "kcal_per_unit") {
      newRecipe.ingredients[index].kcal_per_unit = parseFloat(value) || 0;
    }
    setEditedRecipe(newRecipe);
  }
  
  function saveChanges() {
    onUpdate(editedRecipe);
    setIsEditing(false);
    toast.success("Receita atualizada!");
  }
  
  function cancelEdit() {
    setEditedRecipe(deepCopy(recipe));
    setIsEditing(false);
  }
  
  function resetRecipe() {
    onReset();
    setEditedRecipe(deepCopy(DEFAULT_RECIPES[recipe.id]));
    toast.info("Receita restaurada ao padrão");
  }
  
  useEffect(function() {
    setEditedRecipe(deepCopy(recipe));
  }, [recipe]);
  
  return (
    <Card className="bg-card border-border" style={{ borderColor: recipe.color + "50" }}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: recipe.color }}></div>
              {recipe.name}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>
          </div>
          <div className="flex gap-2">
            {!isEditing ? (
              <Button variant="outline" size="sm" onClick={function() { setIsEditing(true); }} className="gap-1">
                <Edit3 className="w-4 h-4" /> Editar
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={cancelEdit}>Cancelar</Button>
                <Button size="sm" onClick={saveChanges} className="gap-1 bg-primary">
                  <Check className="w-4 h-4" /> Salvar
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Totais da Receita Base */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl text-center" style={{ backgroundColor: recipe.color + "15" }}>
            <Zap className="w-6 h-6 mx-auto mb-2" style={{ color: recipe.color }} />
            <p className="text-2xl font-mono font-bold" style={{ color: recipe.color }}>
              {totals.totalKcal.toFixed(0)}
            </p>
            <p className="text-sm text-muted-foreground">kcal (base)</p>
          </div>
          <div className="p-4 rounded-xl bg-muted/50 text-center">
            <Droplets className="w-6 h-6 text-secondary mx-auto mb-2" />
            <p className="text-2xl font-mono font-bold text-secondary">
              {totals.totalVolume.toFixed(0)}
            </p>
            <p className="text-sm text-muted-foreground">ml (base)</p>
          </div>
        </div>
        
        {/* Lista de Ingredientes */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h4 className="font-medium">Ingredientes da Receita Base</h4>
            {isEditing && (
              <Button variant="ghost" size="sm" onClick={resetRecipe} className="text-xs gap-1">
                <RotateCcw className="w-3 h-3" /> Restaurar Padrão
              </Button>
            )}
          </div>
          
          {isEditing ? (
            <div className="space-y-3">
              {editedRecipe.ingredients.map(function(ing, index) {
                return (
                  <div key={index} className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg bg-muted/30">
                    <div className="col-span-5">
                      <Input 
                        className="h-8 text-sm bg-background" 
                        value={ing.name}
                        onChange={function(e) { handleIngredientChange(index, "name", e.target.value); }}
                      />
                    </div>
                    <div className="col-span-3">
                      <Input 
                        type="number"
                        className="h-8 text-sm bg-background font-mono"
                        value={ing.quantity}
                        onChange={function(e) { handleIngredientChange(index, "quantity", e.target.value); }}
                      />
                    </div>
                    <div className="col-span-2 text-sm text-muted-foreground text-center">
                      {ing.unit}
                    </div>
                    <div className="col-span-2">
                      <Input 
                        type="number"
                        step="0.01"
                        className="h-8 text-sm bg-background font-mono"
                        value={ing.kcal_per_unit}
                        onChange={function(e) { handleIngredientChange(index, "kcal_per_unit", e.target.value); }}
                        title="kcal por unidade"
                      />
                    </div>
                  </div>
                );
              })}
              <p className="text-xs text-muted-foreground">* Última coluna: kcal por grama (ou por unidade para ovos)</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recipe.ingredients.map(function(ing, index) {
                var kcal = ing.unit === "un" ? ing.quantity * ing.kcal_per_unit : ing.quantity * ing.kcal_per_unit;
                return (
                  <div key={index} className="ingredient-row text-sm">
                    <span className="font-medium">{ing.name}</span>
                    <span className="font-mono text-muted-foreground">
                      {ing.quantity} {ing.unit}
                    </span>
                    <span className="font-mono" style={{ color: recipe.color }}>
                      {kcal.toFixed(0)} kcal
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <Separator />
        
        {/* Escala */}
        <div className="p-4 rounded-xl bg-muted/30">
          <div className="flex items-center justify-between mb-3">
            <Label className="flex items-center gap-2">
              <Scale className="w-4 h-4" />
              Fator de Escala (visualização)
            </Label>
            <span className="font-mono font-bold text-primary text-lg">
              {scaleFactor.toFixed(2)}×
            </span>
          </div>
          <Slider
            value={[scaleFactor * 100]}
            onValueChange={function(v) { onScaleChange(v[0] / 100); }}
            min={10}
            max={300}
            step={5}
            className="[&_[role=slider]]:bg-primary"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>0.1×</span>
            <span>1×</span>
            <span>3×</span>
          </div>
          
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="p-2 rounded bg-background text-center">
              <p className="text-lg font-mono font-bold" style={{ color: recipe.color }}>
                {scaledTotals.totalKcal.toFixed(0)}
              </p>
              <p className="text-xs text-muted-foreground">kcal escalado</p>
            </div>
            <div className="p-2 rounded bg-background text-center">
              <p className="text-lg font-mono font-bold text-secondary">
                {scaledTotals.totalVolume.toFixed(0)}
              </p>
              <p className="text-xs text-muted-foreground">ml escalado</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Componente de Diluição de Leite
function MilkDilutionCard(props) {
  var recipe = props.recipe;
  var onUpdate = props.onUpdate;
  var onReset = props.onReset;
  
  var milkIng = recipe.ingredients.find(function(i) { return i.key !== "agua"; });
  var waterIng = recipe.ingredients.find(function(i) { return i.key === "agua"; });
  
  var milkGrams = milkIng ? milkIng.quantity : 100;
  var waterMl = waterIng ? waterIng.quantity : 100;
  
  var totalKcal = milkGrams * (milkIng ? milkIng.kcal_per_unit : 5.3);
  var totalVolume = milkGrams + waterMl;
  var kcalPerMl = totalKcal / totalVolume;
  var ratio = waterMl / milkGrams;
  
  function updateMilk(grams) {
    var newRecipe = deepCopy(recipe);
    var milkIdx = newRecipe.ingredients.findIndex(function(i) { return i.key !== "agua"; });
    if (milkIdx >= 0) {
      newRecipe.ingredients[milkIdx].quantity = grams;
    }
    onUpdate(newRecipe);
  }
  
  function updateWater(ml) {
    var newRecipe = deepCopy(recipe);
    var waterIdx = newRecipe.ingredients.findIndex(function(i) { return i.key === "agua"; });
    if (waterIdx >= 0) {
      newRecipe.ingredients[waterIdx].quantity = ml;
    }
    onUpdate(newRecipe);
  }
  
  function setRatio(newRatio) {
    var newRecipe = deepCopy(recipe);
    var waterIdx = newRecipe.ingredients.findIndex(function(i) { return i.key === "agua"; });
    if (waterIdx >= 0) {
      newRecipe.ingredients[waterIdx].quantity = milkGrams * newRatio;
    }
    onUpdate(newRecipe);
  }
  
  return (
    <Card className="bg-card border-border" style={{ borderColor: recipe.color + "50" }}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Milk className="w-5 h-5" style={{ color: recipe.color }} />
              {recipe.name}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onReset} className="gap-1">
            <RotateCcw className="w-4 h-4" /> Reset
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Controles de Diluição */}
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>{milkIng ? milkIng.name : "Leite"} (gramas)</Label>
              <span className="font-mono text-sm">{milkGrams}g</span>
            </div>
            <Slider 
              value={[milkGrams]} 
              onValueChange={function(v) { updateMilk(v[0]); }}
              min={10}
              max={200}
              step={5}
            />
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>Água (ml)</Label>
              <span className="font-mono text-sm">{waterMl}ml</span>
            </div>
            <Slider 
              value={[waterMl]} 
              onValueChange={function(v) { updateWater(v[0]); }}
              min={0}
              max={500}
              step={10}
            />
          </div>
        </div>
        
        {/* Proporções Rápidas */}
        <div>
          <Label className="text-sm mb-2 block">Proporção Leite:Água</Label>
          <div className="flex gap-2">
            {[
              { label: "1:0.5", value: 0.5 },
              { label: "1:1", value: 1 },
              { label: "1:2", value: 2 },
              { label: "1:3", value: 3 }
            ].map(function(r) {
              return (
                <Button 
                  key={r.label}
                  variant={Math.abs(ratio - r.value) < 0.1 ? "default" : "outline"}
                  size="sm"
                  onClick={function() { setRatio(r.value); }}
                  className="flex-1"
                >
                  {r.label}
                </Button>
              );
            })}
          </div>
        </div>
        
        <Separator />
        
        {/* Resultados */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-xl text-center" style={{ backgroundColor: recipe.color + "15" }}>
            <p className="text-xl font-mono font-bold" style={{ color: recipe.color }}>
              {totalKcal.toFixed(0)}
            </p>
            <p className="text-xs text-muted-foreground">kcal total</p>
          </div>
          <div className="p-3 rounded-xl bg-secondary/10 text-center">
            <p className="text-xl font-mono font-bold text-secondary">
              {totalVolume.toFixed(0)}
            </p>
            <p className="text-xs text-muted-foreground">ml total</p>
          </div>
          <div className="p-3 rounded-xl bg-muted/50 text-center">
            <p className="text-xl font-mono font-bold text-primary">
              {kcalPerMl.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground">kcal/ml</p>
          </div>
        </div>
        
        <div className="p-3 rounded-lg bg-muted/30 text-sm">
          <p className="text-muted-foreground">
            <strong>Proporção atual:</strong> 1:{ratio.toFixed(1)} (leite:água)
          </p>
          <p className="text-muted-foreground mt-1">
            Esta diluição será usada nos cálculos de dieta.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Recipes() {
  // Carregar receitas salvas ou usar padrão
  var savedRecipes = null;
  try {
    var saved = localStorage.getItem("tamandua_recipes");
    if (saved) {
      savedRecipes = JSON.parse(saved);
    }
  } catch (e) {}
  
  var [recipes, setRecipes] = useState(savedRecipes || deepCopy(DEFAULT_RECIPES));
  var [scaleFactors, setScaleFactors] = useState({
    sucedaneo: 1,
    papa_tamandua: 1,
    leite_cabra: 1,
    petmilk: 1
  });
  
  // Salvar no localStorage sempre que mudar
  useEffect(function() {
    localStorage.setItem("tamandua_recipes", JSON.stringify(recipes));
  }, [recipes]);
  
  function updateRecipe(recipeId, newRecipe) {
    var newRecipes = deepCopy(recipes);
    newRecipes[recipeId] = newRecipe;
    setRecipes(newRecipes);
  }
  
  function resetRecipe(recipeId) {
    var newRecipes = deepCopy(recipes);
    newRecipes[recipeId] = deepCopy(DEFAULT_RECIPES[recipeId]);
    setRecipes(newRecipes);
  }
  
  function resetAllRecipes() {
    setRecipes(deepCopy(DEFAULT_RECIPES));
    toast.success("Todas as receitas restauradas ao padrão!");
  }

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Utensils className="w-8 h-8 text-primary" />
            Receitas
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure as receitas base e diluições. As alterações serão usadas nos cálculos.
          </p>
        </div>
        <Button variant="outline" onClick={resetAllRecipes} className="gap-2">
          <RotateCcw className="w-4 h-4" /> Resetar Tudo
        </Button>
      </div>

      <Tabs defaultValue="recipes" className="space-y-6">
        <TabsList className="bg-muted">
          <TabsTrigger value="recipes">Receitas Principais</TabsTrigger>
          <TabsTrigger value="milks">Diluição de Leites</TabsTrigger>
          <TabsTrigger value="ingredients">Tabela de Ingredientes</TabsTrigger>
        </TabsList>

        {/* Receitas Principais */}
        <TabsContent value="recipes" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <EditableRecipeCard 
              recipe={recipes.sucedaneo}
              onUpdate={function(r) { updateRecipe("sucedaneo", r); }}
              onReset={function() { resetRecipe("sucedaneo"); }}
              scaleFactor={scaleFactors.sucedaneo}
              onScaleChange={function(f) { setScaleFactors(function(p) { return { ...p, sucedaneo: f }; }); }}
            />
            <EditableRecipeCard 
              recipe={recipes.papa_tamandua}
              onUpdate={function(r) { updateRecipe("papa_tamandua", r); }}
              onReset={function() { resetRecipe("papa_tamandua"); }}
              scaleFactor={scaleFactors.papa_tamandua}
              onScaleChange={function(f) { setScaleFactors(function(p) { return { ...p, papa_tamandua: f }; }); }}
            />
          </div>
        </TabsContent>

        {/* Diluição de Leites */}
        <TabsContent value="milks" className="space-y-6">
          <div className="p-4 rounded-xl bg-muted/30 border border-border mb-4">
            <h3 className="font-medium mb-2 flex items-center gap-2">
              <Milk className="w-5 h-5 text-primary" />
              Configuração de Diluição
            </h3>
            <p className="text-sm text-muted-foreground">
              Configure a proporção de diluição dos leites em pó. As calorias dependem apenas da quantidade de leite em pó.
              A água altera somente o volume final e a densidade energética.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MilkDilutionCard 
              recipe={recipes.leite_cabra}
              onUpdate={function(r) { updateRecipe("leite_cabra", r); }}
              onReset={function() { resetRecipe("leite_cabra"); }}
            />
            <MilkDilutionCard 
              recipe={recipes.petmilk}
              onUpdate={function(r) { updateRecipe("petmilk", r); }}
              onReset={function() { resetRecipe("petmilk"); }}
            />
          </div>
        </TabsContent>

        {/* Tabela de Ingredientes */}
        <TabsContent value="ingredients">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">Valores Calóricos dos Ingredientes</CardTitle>
              <p className="text-sm text-muted-foreground">
                Valores de referência para ingredientes
              </p>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 font-medium">Ingrediente</th>
                      <th className="text-right py-3 px-4 font-medium">kcal/100g</th>
                      <th className="text-right py-3 px-4 font-medium">kcal/g</th>
                    </tr>
                  </thead>
                  <tbody>
                    {INGREDIENTS_INFO.map(function(ing, index) {
                      return (
                        <tr key={index} className="border-b border-border/50">
                          <td className="py-3 px-4">{ing.name}</td>
                          <td className="py-3 px-4 text-right font-mono text-primary">
                            {ing.kcal_per_100g || (ing.kcal_per_unit ? ing.kcal_per_unit + "/un" : "-")}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-muted-foreground">
                            {ing.kcal_per_g ? ing.kcal_per_g.toFixed(2) : "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
