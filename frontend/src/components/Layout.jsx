import { Outlet, NavLink, useLocation } from "react-router-dom";
import { Calculator, History, Utensils, PawPrint, LayoutDashboard } from "lucide-react";

const navItems = [
  { path: "/", label: "Início", icon: LayoutDashboard },
  { path: "/animais", label: "Animais", icon: PawPrint },
  { path: "/calculadora", label: "Calcular", icon: Calculator },
  { path: "/receitas", label: "Receitas", icon: Utensils },
  { path: "/historico", label: "Histórico", icon: History },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <PawPrint className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground">Tamanduá Nutri</h1>
              <p className="text-xs text-muted-foreground">Manejo Nutricional</p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  data-testid={`nav-${item.path === "/" ? "home" : item.path.slice(1)}`}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      isActive
                        ? "bg-primary/20 text-primary glow-orange"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`
                  }
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-4 border-t border-border">
          <div className="glass rounded-xl p-4">
            <p className="text-xs text-muted-foreground mb-1">Fórmula NED</p>
            <p className="text-sm font-mono text-primary">49 × peso^0.75 × FA</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content min-h-screen pb-24 md:pb-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        <ul className="flex justify-around">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  data-testid={`mobile-nav-${item.path === "/" ? "home" : item.path.slice(1)}`}
                  className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? "anteater-walk" : ""}`} />
                  <span className="text-xs font-medium">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
