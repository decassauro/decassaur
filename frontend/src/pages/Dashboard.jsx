import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calculator, PawPrint, History, Utensils, ArrowRight, AlertTriangle } from "lucide-react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Dashboard() {
  const [animals, setAnimals] = useState([]);
  const [recentCalculations, setRecentCalculations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [animalsRes, historyRes] = await Promise.all([
          axios.get(`${API}/animals`),
          axios.get(`${API}/history?limit=5`)
        ]);
        setAnimals(animalsRes.data);
        setRecentCalculations(historyRes.data);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const quickActions = [
    { label: "Novo Cálculo", path: "/calculadora", icon: Calculator, color: "bg-primary" },
    { label: "Cadastrar Animal", path: "/animais", icon: PawPrint, color: "bg-secondary" },
    { label: "Ver Receitas", path: "/receitas", icon: Utensils, color: "bg-chart-3" },
    { label: "Histórico", path: "/historico", icon: History, color: "bg-chart-4" },
  ];

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Hero Section */}
      <div className="hero-bg rounded-2xl p-8 md:p-12" data-testid="dashboard-hero">
        <div className="max-w-2xl">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Tamanduá <span className="text-primary">Nutri</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-6">
            Sistema de manejo nutricional para tamanduás. Calcule necessidades energéticas,
            ajuste dietas e controle volumes alimentares.
          </p>
          <Link to="/calculadora">
            <Button 
              size="lg" 
              className="btn-primary rounded-xl gap-2"
              data-testid="start-calculation-btn"
            >
              <Calculator className="w-5 h-5" />
              Iniciar Cálculo
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {quickActions.map((action) => (
          <Link key={action.path} to={action.path}>
            <Card 
              className="card-hover cursor-pointer h-full bg-card border-border"
              data-testid={`quick-action-${action.path.slice(1)}`}
            >
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className={`w-12 h-12 rounded-xl ${action.color} flex items-center justify-center`}>
                  <action.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <span className="font-medium text-sm">{action.label}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="stats-card" data-testid="stats-animals">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <PawPrint className="w-4 h-4" />
              Animais Cadastrados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="stats-value">{loading ? "..." : animals.length}</p>
          </CardContent>
        </Card>

        <Card className="stats-card" data-testid="stats-calculations">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calculator className="w-4 h-4" />
              Cálculos Realizados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="stats-value">{loading ? "..." : recentCalculations.length}</p>
          </CardContent>
        </Card>

        <Card className="stats-card" data-testid="stats-formula">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Utensils className="w-4 h-4" />
              Fórmula NED
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-lg text-primary">49 × P<sup>0.75</sup> × FA</p>
            <p className="text-xs text-muted-foreground mt-1">K=49 | T=35°C</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      {recentCalculations.length > 0 && (
        <Card className="bg-card border-border" data-testid="recent-calculations">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Cálculos Recentes
            </CardTitle>
            <Link to="/historico">
              <Button variant="ghost" size="sm" className="gap-1">
                Ver todos <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentCalculations.slice(0, 3).map((calc) => (
                <div 
                  key={calc.id} 
                  className="flex items-center justify-between p-4 rounded-xl bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                      <PawPrint className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{calc.animal_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {calc.weight_kg} kg • {calc.activity_factor === "adulto" ? "Adulto" : 
                          calc.activity_factor === "manutencao" ? "Manutenção" : "Jovem/Doente"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-primary">{calc.ned_kcal} kcal</p>
                    {calc.volume_alert && (
                      <span className="flex items-center gap-1 text-xs text-destructive">
                        <AlertTriangle className="w-3 h-3" /> Volume alto
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg">Fatores de Atividade (FA)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span>Adulto Saudável</span>
              <span className="font-mono font-bold text-primary">FA = 1</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span>Manutenção</span>
              <span className="font-mono font-bold text-primary">FA = 2</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span>Jovem / Doente</span>
              <span className="font-mono font-bold text-primary">FA = 3</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg">Capacidade Estomacal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-secondary/20 border border-secondary/30">
                <p className="text-2xl font-mono font-bold text-secondary">25-50 ml/kg</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Volume máximo recomendado por refeição
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                Volumes acima de 50 ml/kg disparam alerta visual e sugestão de fracionamento.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
