import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, Trash2, PawPrint, Zap, Droplets, AlertTriangle, Calendar, Filter } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function HistoryPage() {
  const [calculations, setCalculations] = useState([]);
  const [animals, setAnimals] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [calcRes, animalsRes] = await Promise.all([
        axios.get(`${API}/history`, { params: selectedAnimal !== "all" ? { animal_id: selectedAnimal } : {} }),
        axios.get(`${API}/animals`)
      ]);
      setCalculations(calcRes.data);
      setAnimals(animalsRes.data);
    } catch (error) {
      toast.error("Erro ao carregar histórico");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedAnimal]);

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/history/${id}`);
      toast.success("Cálculo removido");
      fetchData();
    } catch (error) {
      toast.error("Erro ao remover cálculo");
    }
  };

  const handleClearHistory = async () => {
    try {
      const params = selectedAnimal !== "all" ? { animal_id: selectedAnimal } : {};
      await axios.delete(`${API}/history`, { params });
      toast.success("Histórico limpo");
      fetchData();
    } catch (error) {
      toast.error("Erro ao limpar histórico");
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

  const getActivityLabel = (factor) => {
    const labels = {
      adulto: "Adulto",
      manutencao: "Manutenção",
      jovem_doente: "Jovem/Doente"
    };
    return labels[factor] || factor;
  };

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
            <SelectTrigger className="w-[200px] bg-muted border-border" data-testid="filter-animal-select">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filtrar por animal" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os animais</SelectItem>
              {animals.map((animal) => (
                <SelectItem key={animal.id} value={animal.id}>
                  {animal.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {calculations.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-destructive hover:bg-destructive/10" data-testid="clear-history-btn">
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
          {[1, 2, 3].map((i) => (
            <Card key={i} className="bg-card border-border animate-pulse">
              <CardContent className="p-6 h-32" />
            </Card>
          ))}
        </div>
      ) : calculations.length === 0 ? (
        <Card className="bg-card border-border" data-testid="no-history-message">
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
          <div className="space-y-4 pr-4 stagger-children">
            {calculations.map((calc) => (
              <Card 
                key={calc.id} 
                className="bg-card border-border card-hover"
                data-testid={`history-card-${calc.id}`}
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
                            data-testid={`delete-calc-${calc.id}`}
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
                              onClick={() => handleDelete(calc.id)}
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
                    <div className={`p-3 rounded-lg ${calc.volume_alert ? 'bg-destructive/10' : 'bg-secondary/10'}`}>
                      <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <Droplets className="w-3 h-3" /> Volume
                      </p>
                      <p className={`font-mono font-bold ${calc.volume_alert ? 'text-destructive' : 'text-secondary'}`}>
                        {calc.total_volume_ml} ml
                      </p>
                    </div>
                  </div>

                  {/* Distribution */}
                  <div className="mt-4 p-3 rounded-lg bg-muted/30">
                    <p className="text-xs text-muted-foreground mb-2">Distribuição energética:</p>
                    <div className="flex flex-wrap gap-2">
                      {calc.energy_distribution.sucedaneo_pct > 0 && (
                        <Badge variant="outline" className="bg-chart-1/10 border-chart-1/30 text-chart-1">
                          Sucedâneo: {calc.energy_distribution.sucedaneo_pct}%
                        </Badge>
                      )}
                      {calc.energy_distribution.papa_pct > 0 && (
                        <Badge variant="outline" className="bg-chart-2/10 border-chart-2/30 text-chart-2">
                          Papa: {calc.energy_distribution.papa_pct}%
                        </Badge>
                      )}
                      {calc.energy_distribution.leite_pct > 0 && (
                        <Badge variant="outline" className="bg-chart-3/10 border-chart-3/30 text-chart-3">
                          Leite: {calc.energy_distribution.leite_pct}%
                        </Badge>
                      )}
                      {calc.energy_distribution.racao_tamandua_pct > 0 && (
                        <Badge variant="outline" className="bg-chart-4/10 border-chart-4/30 text-chart-4">
                          Ração Tam.: {calc.energy_distribution.racao_tamandua_pct}%
                        </Badge>
                      )}
                      {calc.energy_distribution.racao_gato_pct > 0 && (
                        <Badge variant="outline" className="bg-chart-5/10 border-chart-5/30 text-chart-5">
                          Ração Gato: {calc.energy_distribution.racao_gato_pct}%
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
