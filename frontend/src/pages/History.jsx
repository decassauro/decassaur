import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { History, Trash2, PawPrint, Zap, Droplets, AlertTriangle, Calendar, Filter, Scale, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

var API = process.env.REACT_APP_BACKEND_URL + "/api";

// Cores das receitas
var COLORS = {
  sucedaneo: "#f97316",
  papa_tamandua: "#22c55e",
  leite_cabra: "#a855f7",
  petmilk: "#ec4899",
  racao_tamandua: "#eab308",
  racao_gato: "#fb923c"
};

export default function HistoryPage() {
  var [calculations, setCalculations] = useState([]);
  var [animals, setAnimals] = useState([]);
  var [selectedAnimal, setSelectedAnimal] = useState("all");
  var [loading, setLoading] = useState(true);
  var [expandedCard, setExpandedCard] = useState("");

  var fetchData = useCallback(function() {
    var params = selectedAnimal !== "all" ? { animal_id: selectedAnimal } : {};
    Promise.all([
      axios.get(API + "/history", { params: params }),
      axios.get(API + "/animals")
    ]).then(function(results) {
      setCalculations(results[0].data);
      setAnimals(results[1].data);
    }).catch(function() {
      toast.error("Erro ao carregar histórico");
    }).finally(function() {
      setLoading(false);
    });
  }, [selectedAnimal]);

  useEffect(function() {
    fetchData();
  }, [fetchData]);

  function handleDelete(id) {
    axios.delete(API + "/history/" + id).then(function() {
      toast.success("Cálculo removido");
      fetchData();
    }).catch(function() {
      toast.error("Erro ao remover cálculo");
    });
  }

  function handleClearHistory() {
    var params = selectedAnimal !== "all" ? { animal_id: selectedAnimal } : {};
    axios.delete(API + "/history", { params: params }).then(function() {
      toast.success("Histórico limpo");
      fetchData();
    }).catch(function() {
      toast.error("Erro ao limpar histórico");
    });
  }

  function formatDate(isoString) {
    var date = new Date(isoString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function getActivityLabel(factor) {
    var labels = {
      adulto: "Adulto",
      manutencao: "Manutenção",
      jovem_doente: "Jovem/Doente"
    };
    return labels[factor] || factor;
  }

  function toggleExpand(id) {
    setExpandedCard(expandedCard === id ? "" : id);
  }

  // Calcular breakdown do trato para exibição
  function getTratoBreakdown(calc) {
    var items = [];
    
    // Se tiver diet_breakdown do frontend, usar
    if (calc.diet_breakdown) {
      if (calc.diet_breakdown.receitas) {
        calc.diet_breakdown.receitas.forEach(function(r) {
          items.push({
            nome: r.nome,
            valor: r.volume_ml.toFixed(0) + " ml",
            kcal: r.kcal,
            tipo: "ml"
          });
        });
      }
      if (calc.diet_breakdown.racoes) {
        calc.diet_breakdown.racoes.forEach(function(r) {
          items.push({
            nome: r.nome,
            valor: r.gramas.toFixed(1) + " g",
            kcal: r.kcal,
            tipo: "g"
          });
        });
      }
    } else {
      // Fallback para diet_details antigo
      if (calc.diet_details) {
        if (calc.diet_details.sucedaneo) {
          items.push({
            nome: "Sucedâneo",
            valor: (calc.diet_details.sucedaneo.total_volume_ml || 0).toFixed(0) + " ml",
            kcal: calc.diet_details.sucedaneo.actual_kcal || calc.diet_details.sucedaneo.target_kcal,
            tipo: "ml",
            color: COLORS.sucedaneo
          });
        }
        if (calc.diet_details.papa_tamandua) {
          items.push({
            nome: "Papa de Tamanduá",
            valor: (calc.diet_details.papa_tamandua.total_volume_ml || 0).toFixed(0) + " ml",
            kcal: calc.diet_details.papa_tamandua.actual_kcal || calc.diet_details.papa_tamandua.target_kcal,
            tipo: "ml",
            color: COLORS.papa_tamandua
          });
        }
        if (calc.diet_details.leite_cabra) {
          items.push({
            nome: "Leite de Cabra",
            valor: (calc.diet_details.leite_cabra.total_volume_ml || 0).toFixed(0) + " ml",
            kcal: calc.diet_details.leite_cabra.actual_kcal || calc.diet_details.leite_cabra.target_kcal,
            tipo: "ml",
            color: COLORS.leite_cabra
          });
        }
        if (calc.diet_details.petmilk) {
          items.push({
            nome: "PetMilk",
            valor: (calc.diet_details.petmilk.total_volume_ml || 0).toFixed(0) + " ml",
            kcal: calc.diet_details.petmilk.actual_kcal || calc.diet_details.petmilk.target_kcal,
            tipo: "ml",
            color: COLORS.petmilk
          });
        }
        if (calc.diet_details.racao_tamandua) {
          items.push({
            nome: "Ração de Tamanduá",
            valor: (calc.diet_details.racao_tamandua.grams || 0).toFixed(1) + " g",
            kcal: calc.diet_details.racao_tamandua.target_kcal,
            tipo: "g",
            color: COLORS.racao_tamandua
          });
        }
        if (calc.diet_details.racao_gato) {
          items.push({
            nome: "Ração de Gato",
            valor: (calc.diet_details.racao_gato.grams || 0).toFixed(1) + " g",
            kcal: calc.diet_details.racao_gato.target_kcal,
            tipo: "g",
            color: COLORS.racao_gato
          });
        }
      }
    }
    
    return items;
  }

  // Gerar resumo do trato
  function getTratoSummary(calc) {
    var items = getTratoBreakdown(calc);
    if (items.length === 0) return null;
    
    var parts = items.map(function(item) {
      return item.valor + " de " + item.nome;
    });
    
    return parts.join(" + ");
  }

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <History className="w-8 h-8 text-primary" />
            Histórico
          </h1>
          <p className="text-muted-foreground mt-1">
            Cálculos salvos anteriormente
          </p>
        </div>

        <div className="flex gap-3">
          <Select value={selectedAnimal} onValueChange={setSelectedAnimal}>
            <SelectTrigger className="w-[200px] bg-muted border-border">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filtrar por animal" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os animais</SelectItem>
              {animals.map(function(animal) {
                return (
                  <SelectItem key={animal.id} value={animal.id}>
                    {animal.name}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          {calculations.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Limpar
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-card border-border">
                <AlertDialogHeader>
                  <AlertDialogTitle>Limpar histórico?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {selectedAnimal !== "all" 
                      ? "Todos os cálculos deste animal serão removidos."
                      : "Todos os cálculos serão removidos."
                    } Esta ação não pode ser desfeita.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction 
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={handleClearHistory}
                  >
                    Limpar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(function(i) {
            return (
              <Card key={i} className="bg-card border-border animate-pulse">
                <CardContent className="p-6 h-32" />
              </Card>
            );
          })}
        </div>
      ) : calculations.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <History className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">Nenhum cálculo salvo</h3>
            <p className="text-muted-foreground">
              Os cálculos que você salvar aparecerão aqui.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-250px)]">
          <div className="space-y-4 pr-4">
            {calculations.map(function(calc) {
              var tratoItems = getTratoBreakdown(calc);
              var isExpanded = expandedCard === calc.id;
              
              return (
                <Card 
                  key={calc.id} 
                  className="bg-card border-border"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                          <PawPrint className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{calc.animal_name}</CardTitle>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            {formatDate(calc.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {calc.volume_alert && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Volume alto
                          </Badge>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="bg-card border-border">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover cálculo?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Este cálculo será removido do histórico.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction 
                                className="bg-destructive text-destructive-foreground"
                                onClick={function() { handleDelete(calc.id); }}
                              >
                                Remover
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Info básica */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-3 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground mb-1">Peso</p>
                        <p className="font-mono font-bold">{calc.weight_kg} kg</p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground mb-1">Fator</p>
                        <p className="font-medium">{getActivityLabel(calc.activity_factor)}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-primary/10">
                        <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                          <Zap className="w-3 h-3" /> NED
                        </p>
                        <p className="font-mono font-bold text-primary">{calc.ned_kcal} kcal</p>
                      </div>
                      <div className={"p-3 rounded-lg " + (calc.volume_alert ? "bg-destructive/10" : "bg-secondary/10")}>
                        <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                          <Droplets className="w-3 h-3" /> Volume
                        </p>
                        <p className={"font-mono font-bold " + (calc.volume_alert ? "text-destructive" : "text-secondary")}>
                          {calc.total_volume_ml} ml
                        </p>
                      </div>
                    </div>

                    {/* Trato Final - Resumo */}
                    {tratoItems.length > 0 && (
                      <div className="mt-4">
                        <div 
                          className="p-4 rounded-xl bg-primary/5 border border-primary/20 cursor-pointer"
                          onClick={function() { toggleExpand(calc.id); }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Scale className="w-5 h-5 text-primary" />
                              <span className="font-medium text-primary">Trato Final</span>
                            </div>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </Button>
                          </div>
                          
                          {/* Resumo inline */}
                          <div className="mt-2 flex flex-wrap gap-2">
                            {tratoItems.map(function(item, idx) {
                              var color = item.color || (item.tipo === "ml" ? "#3b82f6" : "#eab308");
                              return (
                                <Badge 
                                  key={idx} 
                                  variant="outline" 
                                  className="font-mono"
                                  style={{ borderColor: color + "50", backgroundColor: color + "10", color: color }}
                                >
                                  {item.valor} {item.nome.split(" ")[0]}
                                </Badge>
                              );
                            })}
                          </div>
                          
                          {/* Detalhes expandidos */}
                          {isExpanded && (
                            <div className="mt-4 pt-4 border-t border-border/50 space-y-2">
                              {tratoItems.filter(function(i) { return i.tipo === "ml"; }).length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-xs text-muted-foreground font-medium">VOLUME (ml)</p>
                                  {tratoItems.filter(function(i) { return i.tipo === "ml"; }).map(function(item, idx) {
                                    return (
                                      <div key={idx} className="flex justify-between text-sm">
                                        <span>{item.nome}</span>
                                        <span className="font-mono font-bold">{item.valor}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              
                              {tratoItems.filter(function(i) { return i.tipo === "g"; }).length > 0 && (
                                <div className="space-y-1 mt-2">
                                  <p className="text-xs text-muted-foreground font-medium">PESO (gramas)</p>
                                  {tratoItems.filter(function(i) { return i.tipo === "g"; }).map(function(item, idx) {
                                    return (
                                      <div key={idx} className="flex justify-between text-sm">
                                        <span>{item.nome}</span>
                                        <span className="font-mono font-bold">{item.valor}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Distribuição percentual */}
                    <div className="mt-4 p-3 rounded-lg bg-muted/30">
                      <p className="text-xs text-muted-foreground mb-2">Distribuição energética:</p>
                      <div className="flex flex-wrap gap-2">
                        {calc.energy_distribution.sucedaneo_pct > 0 && (
                          <Badge variant="outline" style={{ backgroundColor: COLORS.sucedaneo + "10", borderColor: COLORS.sucedaneo + "30", color: COLORS.sucedaneo }}>
                            Sucedâneo: {calc.energy_distribution.sucedaneo_pct}%
                          </Badge>
                        )}
                        {calc.energy_distribution.papa_pct > 0 && (
                          <Badge variant="outline" style={{ backgroundColor: COLORS.papa_tamandua + "10", borderColor: COLORS.papa_tamandua + "30", color: COLORS.papa_tamandua }}>
                            Papa: {calc.energy_distribution.papa_pct}%
                          </Badge>
                        )}
                        {calc.energy_distribution.leite_cabra_pct > 0 && (
                          <Badge variant="outline" style={{ backgroundColor: COLORS.leite_cabra + "10", borderColor: COLORS.leite_cabra + "30", color: COLORS.leite_cabra }}>
                            Leite Cabra: {calc.energy_distribution.leite_cabra_pct}%
                          </Badge>
                        )}
                        {calc.energy_distribution.petmilk_pct > 0 && (
                          <Badge variant="outline" style={{ backgroundColor: COLORS.petmilk + "10", borderColor: COLORS.petmilk + "30", color: COLORS.petmilk }}>
                            PetMilk: {calc.energy_distribution.petmilk_pct}%
                          </Badge>
                        )}
                        {calc.energy_distribution.racao_tamandua_pct > 0 && (
                          <Badge variant="outline" style={{ backgroundColor: COLORS.racao_tamandua + "10", borderColor: COLORS.racao_tamandua + "30", color: COLORS.racao_tamandua }}>
                            Ração Tam.: {calc.energy_distribution.racao_tamandua_pct}%
                          </Badge>
                        )}
                        {calc.energy_distribution.racao_gato_pct > 0 && (
                          <Badge variant="outline" style={{ backgroundColor: COLORS.racao_gato + "10", borderColor: COLORS.racao_gato + "30", color: COLORS.racao_gato }}>
                            Ração Gato: {calc.energy_distribution.racao_gato_pct}%
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
