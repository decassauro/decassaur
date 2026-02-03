import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Animals from "@/pages/Animals";
import AnimalHistory from "@/pages/AnimalHistory";
import Calculator from "@/pages/Calculator";
import Recipes from "@/pages/Recipes";
import History from "@/pages/History";
import "@/App.css";

function App() {
  return (
    <div className="app-container">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="animais" element={<Animals />} />
            <Route path="animais/:animalId/historico" element={<AnimalHistory />} />
            <Route path="calculadora" element={<Calculator />} />
            <Route path="receitas" element={<Recipes />} />
            <Route path="historico" element={<History />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;
