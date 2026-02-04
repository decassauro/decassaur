import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, PawPrint, Scale, TrendingUp, TrendingDown, Minus, History, Calculator, Plus, Calendar } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AnimalHistory() {
  const { animalId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newWeight, setNewWeight] = useState("");
  const [weightNotes, setWeightNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/animals/${animalId}/history`);
      setData(response.data);
    } catch (error) {
      toast.error("Erro ao carregar histórico");
      navigate("/animais");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [animalId]);

  const addWeight = async () => {
    if (!newWeight) {
      toast.error("Informe o peso");
      return;
    }
    setSaving(true);
    try {
      await axios.post(`${API}/animals/${animalId}/weight`, {
        weight_kg: parseFloat(newWeight),
        notes: weightNotes
      });
      toast.success("Peso registrado!");
      setDialogOpen(false);
      setNewWeight("");
      setWeightNotes("");
      fetchHistory();
    } catch (error) {
      toast.error("Erro ao registrar peso");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatShortDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <PawPrint className="w-12 h-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { animal, weight_history, calculations, summary } = data;
  const weightTrend = summary.total_weight_change > 0 ? "up" : summary.total_weight_change < 0 ? "down" : "stable";

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate("/animais")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <PawPrint className="w-8 h-8 text-primary" />
              {animal.name}
            </h1>
            <p className="text-muted-foreground">{animal.identifier}</p>
          </div>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-primary gap-2">
              <Plus className="w-5 h-5" />
              Registrar Peso
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>Registrar Novo Peso</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Peso atual: {animal.weight_kg} kg</Label>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-weight">Novo Peso (kg)</Label>
                <Input
                  id="new-weight"
                  type="number"
                  step="0.1"
                  placeholder="Ex: 26.5"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight-notes">Observações</Label>
                <Input
                  id="weight-notes"
                  placeholder="Ex: Pesagem mensal"
                  value={weightNotes}
                  onChange={(e) => setWeightNotes(e.target.value)}
                  className="bg-muted"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button className="btn-primary flex-1" onClick={addWeight} disabled={saving}>
                  {saving ? "Salvando..." : "Registrar"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <Scale className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-mono font-bold text-primary">{animal.weight_kg} kg</p>
            <p className="text-xs text-muted-foreground">Peso Atual</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            {weightTrend === "up" ? (
              <TrendingUp className="w-6 h-6 text-green-500 mx-auto mb-2" />
            ) : weightTrend === "down" ? (
              <TrendingDown className="w-6 h-6 text-red-500 mx-auto mb-2" />
            ) : (
              <Minus className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
            )}
            <p className={`text-2xl font-mono font-bold ${weightTrend === "up" ? "text-green-500" : weightTrend === "down" ? "text-red-500" : "text-yellow-500"}`}>
              {summary.total_weight_change > 0 ? "+" : ""}{summary.total_weight_change?.toFixed(1) || 0} kg
            </p>
            <p className="text-xs text-muted-foreground">Variação Total</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <History className="w-6 h-6 text-secondary mx-auto mb-2" />
            <p className="text-2xl font-mono font-bold text-secondary">{summary.total_weight_records}</p>
            <p className="text-xs text-muted-foreground">Pesagens</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <Calculator className="w-6 h-6 text-chart-3 mx-auto mb-2" />
            <p className="text-2xl font-mono font-bold text-chart-3">{summary.total_calculations}</p>
            <p className="text-xs text-muted-foreground">Cálculos</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weight History */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Scale className="w-5 h-5 text-primary" />
              Histórico de Peso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-3">
                {weight_history.slice().reverse().map((record, index) => (
                  <div key={index} className="p-4 rounded-xl bg-muted/50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">{formatDate(record.date)}</span>
                      </div>
                      {record.change !== null && (
                        <Badge variant={record.change > 0 ? "default" : record.change < 0 ? "destructive" : "secondary"} className="gap-1">
                          {record.change > 0 ? <TrendingUp className="w-3 h-3" /> : record.change < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                          {record.change > 0 ? "+" : ""}{record.change?.toFixed(2)} kg
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-2xl font-mono font-bold">{record.weight_kg} kg</p>
                      {record.change_pct !== null && (
                        <span className={`text-sm ${record.change > 0 ? "text-green-500" : record.change < 0 ? "text-red-500" : "text-muted-foreground"}`}>
                          ({record.change > 0 ? "+" : ""}{record.change_pct?.toFixed(1)}%)
                        </span>
                      )}
                    </div>
                    {record.notes && (
                      <p className="text-sm text-muted-foreground mt-2">{record.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Calculation History */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calculator className="w-5 h-5 text-chart-3" />
              Últimos Cálculos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] pr-4">
              {calculations.length === 0 ? (
                <div className="text-center py-8">
                  <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Nenhum cálculo registrado</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {calculations.map((calc) => (
                    <div key={calc.id} className="p-4 rounded-xl bg-muted/50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">{formatDate(calc.created_at)}</span>
                        <Badge variant="outline" className="text-primary border-primary">
                          {calc.ned_kcal} kcal
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                        <div>
                          <span className="text-muted-foreground">Peso:</span>
                          <span className="ml-2 font-mono">{calc.weight_kg} kg</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">FA:</span>
                          <span className="ml-2 font-mono">
                            {calc.activity_factor === "adulto" ? "1" : calc.activity_factor === "manutencao" ? "2" : "3"}
                          </span>
                        </div>
                      </div>

                      <Separator className="my-2" />

                      <div className="space-y-1 text-sm">
                        <p className="text-muted-foreground mb-1">Distribuição:</p>
                        <div className="flex flex-wrap gap-1">
                          {calc.energy_distribution.sucedaneo_pct > 0 && (
                            <Badge variant="outline" className="text-xs bg-orange-500/10 border-orange-500/30 text-orange-500">
                              Sucedâneo: {calc.energy_distribution.sucedaneo_pct}%
                            </Badge>
                          )}
                          {calc.energy_distribution.papa_pct > 0 && (
                            <Badge variant="outline" className="text-xs bg-green-500/10 border-green-500/30 text-green-500">
                              Papa: {calc.energy_distribution.papa_pct}%
                            </Badge>
                          )}
                          {calc.energy_distribution.leite_pct > 0 && (
                            <Badge variant="outline" className="text-xs bg-purple-500/10 border-purple-500/30 text-purple-500">
                              Leite: {calc.energy_distribution.leite_pct}%
                            </Badge>
                          )}
                          {calc.energy_distribution.racao_tamandua_pct > 0 && (
                            <Badge variant="outline" className="text-xs bg-yellow-500/10 border-yellow-500/30 text-yellow-500">
                              Ração Tam: {calc.energy_distribution.racao_tamandua_pct}%
                            </Badge>
                          )}
                          {calc.energy_distribution.racao_gato_pct > 0 && (
                            <Badge variant="outline" className="text-xs bg-amber-500/10 border-amber-500/30 text-amber-500">
                              Ração Gato: {calc.energy_distribution.racao_gato_pct}%
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 pt-2 border-t border-border/50">
                        <p className="text-xs text-muted-foreground mb-2">Detalhamento:</p>
                        
                        {/* Recipe ingredients in ml */}
                        {calc.ingredient_breakdown?.receitas_ml?.length > 0 && (
                          <div className="mb-2">
                            <p className="text-xs font-medium text-muted-foreground">Receitas (ml):</p>
                            <div className="grid grid-cols-2 gap-1 text-xs mt-1">
                              {calc.ingredient_breakdown.receitas_ml.map((ing, idx) => (
                                <div key={idx} className="flex justify-between">
                                  <span className="truncate">{ing.ingrediente}</span>
                                  <span className="font-mono">{ing.quantidade.toFixed(1)} {ing.unidade}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Rações in grams */}
                        {calc.ingredient_breakdown?.racoes_g?.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">Rações (g):</p>
                            <div className="grid grid-cols-1 gap-1 text-xs mt-1">
                              {calc.ingredient_breakdown.racoes_g.map((ing, idx) => (
                                <div key={idx} className="flex justify-between">
                                  <span>{ing.ingrediente}</span>
                                  <span className="font-mono font-bold">{ing.quantidade.toFixed(1)} gramas</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Fallback for old calculations */}
                        {!calc.ingredient_breakdown && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Volume:</span>
                            <span className={`font-mono ${calc.volume_alert ? "text-destructive" : ""}`}>
                              {calc.total_volume_ml} ml
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
