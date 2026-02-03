import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Utensils, Scale, Zap, Droplets, Calculator } from "lucide-react";

const RECIPES = {
  sucedaneo: {
    id: "sucedaneo",
    name: "Sucedâneo (09/01/2026)",
    total_kcal: 1079,
    volume_ml: 700,
    description: "Fórmula láctea para filhotes e animais em recuperação",
    ingredients: [
      { name: "Água", quantity: 400, unit: "ml", kcal: 0 },
      { name: "Leite em pó", quantity: 150, unit: "g", kcal: 750 },
      { name: "Creme de leite", quantity: 50, unit: "g", kcal: 86 },
      { name: "Ovo cru", quantity: 3, unit: "un", kcal: 243 },
      { name: "Aminomix", quantity: 10, unit: "g", kcal: 0 },
    ]
  },
  papa_tamandua: {
    id: "papa_tamandua",
    name: "Papa de Tamanduá (2025/391)",
    total_kcal: 1409,
    volume_ml: 1249,
    description: "Dieta completa para tamanduás adultos",
    ingredients: [
      { name: "Água", quantity: 600, unit: "g", kcal: 0 },
      { name: "Banana", quantity: 200, unit: "g", kcal: 178 },
      { name: "Mamão", quantity: 100, unit: "g", kcal: 43 },
      { name: "Beterraba", quantity: 60, unit: "g", kcal: 26 },
      { name: "Ração de tamanduá", quantity: 150, unit: "g", kcal: 486 },
      { name: "Terra de cupim", quantity: 30, unit: "g", kcal: 0 },
      { name: "Coração bovino", quantity: 60, unit: "g", kcal: 100 },
      { name: "Ovo cru", quantity: 4, unit: "un", kcal: 312 },
      { name: "Nutralife", quantity: 44, unit: "g", kcal: 264 },
      { name: "Aminomix", quantity: 5, unit: "g", kcal: 0 },
    ]
  }
};

const INGREDIENTS_INFO = [
  { name: "Ração de Tamanduá", kcal_per_100g: 324, kcal_per_g: 3.24 },
  { name: "Ração de Gato", kcal_per_100g: 373, kcal_per_g: 3.73 },
  { name: "Leite de Cabra (concentrado)", kcal_per_100g: 530, kcal_per_g: 5.30 },
  { name: "PetMilk (concentrado)", kcal_per_100g: 527.3, kcal_per_g: 5.27 },
  { name: "Água", kcal_per_100g: 0, kcal_per_g: 0 },
];

function RecipeCard({ recipe, scaleFactor, onScaleChange }) {
  const scaledIngredients = recipe.ingredients.map(ing => ({
    ...ing,
    scaledQuantity: ing.quantity * scaleFactor,
    scaledKcal: ing.kcal * scaleFactor
  }));

  const totalKcal = recipe.total_kcal * scaleFactor;
  const totalVolume = recipe.volume_ml * scaleFactor;

  return (
    <Card className="bg-card border-border" data-testid={`recipe-card-${recipe.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-xl">{recipe.name}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>
          </div>
          <Badge variant="outline" className="text-primary border-primary">
            {recipe.total_kcal} kcal original
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Scale Control */}
        <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
          <div className="flex items-center justify-between mb-3">
            <Label className="flex items-center gap-2">
              <Scale className="w-4 h-4" />
              Fator de Escala
            </Label>
            <span className="font-mono font-bold text-primary text-lg">
              {scaleFactor.toFixed(2)}×
            </span>
          </div>
          <Slider
            data-testid={`scale-slider-${recipe.id}`}
            value={[scaleFactor * 100]}
            onValueChange={([value]) => onScaleChange(value / 100)}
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
        </div>

        {/* Scaled Results */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-muted/50 text-center">
            <Zap className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-mono font-bold text-primary">
              {totalKcal.toFixed(0)}
            </p>
            <p className="text-sm text-muted-foreground">kcal total</p>
          </div>
          <div className="p-4 rounded-xl bg-muted/50 text-center">
            <Droplets className="w-6 h-6 text-secondary mx-auto mb-2" />
            <p className="text-2xl font-mono font-bold text-secondary">
              {totalVolume.toFixed(0)}
            </p>
            <p className="text-sm text-muted-foreground">ml volume</p>
          </div>
        </div>

        <Separator />

        {/* Ingredients Table */}
        <div>
          <h4 className="font-medium mb-3">Ingredientes Escalados</h4>
          <div className="space-y-2">
            {scaledIngredients.map((ing, index) => (
              <div 
                key={index}
                className="ingredient-row text-sm"
              >
                <span className="font-medium">{ing.name}</span>
                <span className="font-mono text-muted-foreground">
                  {ing.scaledQuantity.toFixed(1)} {ing.unit}
                </span>
                <span className="font-mono text-primary">
                  {ing.scaledKcal.toFixed(0)} kcal
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function TargetKcalCalculator({ recipe }) {
  const [targetKcal, setTargetKcal] = useState(recipe.total_kcal);
  const scaleFactor = targetKcal / recipe.total_kcal;

  const scaledIngredients = recipe.ingredients.map(ing => ({
    ...ing,
    scaledQuantity: ing.quantity * scaleFactor,
    scaledKcal: ing.kcal * scaleFactor
  }));

  return (
    <Card className="bg-card border-border" data-testid={`target-calc-${recipe.id}`}>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" />
          Calcular por Energia Desejada
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="target-kcal">Energia desejada (kcal)</Label>
          <Input
            id="target-kcal"
            data-testid={`target-kcal-input-${recipe.id}`}
            type="number"
            value={targetKcal}
            onChange={(e) => setTargetKcal(parseFloat(e.target.value) || 0)}
            className="bg-muted border-border font-mono"
          />
        </div>

        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-sm text-muted-foreground">
            Fator de escala: <span className="font-mono font-bold text-primary">{scaleFactor.toFixed(3)}×</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Volume resultante: <span className="font-mono font-bold text-secondary">{(recipe.volume_ml * scaleFactor).toFixed(0)} ml</span>
          </p>
        </div>

        <Separator />

        <div className="space-y-2">
          <h4 className="font-medium text-sm">Quantidades necessárias:</h4>
          {scaledIngredients.map((ing, index) => (
            <div key={index} className="flex justify-between text-sm py-1">
              <span>{ing.name}</span>
              <span className="font-mono">{ing.scaledQuantity.toFixed(1)} {ing.unit}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Recipes() {
  const [scaleFactors, setScaleFactors] = useState({
    sucedaneo: 1,
    papa_tamandua: 1
  });

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Utensils className="w-8 h-8 text-primary" />
          Receitas
        </h1>
        <p className="text-muted-foreground mt-1">
          Receitas pré-cadastradas com ajuste proporcional
        </p>
      </div>

      <Tabs defaultValue="recipes" className="space-y-6">
        <TabsList className="bg-muted">
          <TabsTrigger value="recipes" data-testid="tab-recipes">Receitas</TabsTrigger>
          <TabsTrigger value="calculator" data-testid="tab-calculator">Calculadora</TabsTrigger>
          <TabsTrigger value="ingredients" data-testid="tab-ingredients">Ingredientes</TabsTrigger>
        </TabsList>

        <TabsContent value="recipes" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RecipeCard 
              recipe={RECIPES.sucedaneo}
              scaleFactor={scaleFactors.sucedaneo}
              onScaleChange={(factor) => setScaleFactors(prev => ({ ...prev, sucedaneo: factor }))}
            />
            <RecipeCard 
              recipe={RECIPES.papa_tamandua}
              scaleFactor={scaleFactors.papa_tamandua}
              onScaleChange={(factor) => setScaleFactors(prev => ({ ...prev, papa_tamandua: factor }))}
            />
          </div>
        </TabsContent>

        <TabsContent value="calculator" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TargetKcalCalculator recipe={RECIPES.sucedaneo} />
            <TargetKcalCalculator recipe={RECIPES.papa_tamandua} />
          </div>
        </TabsContent>

        <TabsContent value="ingredients">
          <Card className="bg-card border-border" data-testid="ingredients-table">
            <CardHeader>
              <CardTitle className="text-lg">Valores Calóricos dos Ingredientes</CardTitle>
              <p className="text-sm text-muted-foreground">
                Valores fixos cadastrados no sistema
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
                    {INGREDIENTS_INFO.map((ing, index) => (
                      <tr key={index} className="border-b border-border/50">
                        <td className="py-3 px-4">{ing.name}</td>
                        <td className="py-3 px-4 text-right font-mono text-primary">
                          {ing.kcal_per_100g}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-muted-foreground">
                          {ing.kcal_per_g.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Milk Dilution Info */}
          <Card className="bg-card border-border mt-6">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Droplets className="w-5 h-5 text-chart-3" />
                Regra de Diluição dos Leites
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                A diluição dos leites concentrados segue as seguintes regras:
              </p>
              
              <div className="p-4 rounded-xl bg-muted/50 space-y-3">
                <div className="font-mono text-sm">
                  <p className="text-primary">kcal_total = gramas_leite × kcal_por_grama</p>
                  <p className="text-secondary">volume_final_ml = gramas_leite + ml_agua</p>
                  <p className="text-chart-3">densidade_kcal_ml = kcal_total ÷ volume_final_ml</p>
                </div>
              </div>

              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• As calorias dependem <strong>somente</strong> da quantidade de leite</li>
                <li>• A água apenas altera o volume e a densidade energética</li>
                <li>• Proporções comuns: 1:1, 1:2, 1:3 (leite:água)</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
