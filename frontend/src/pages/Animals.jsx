import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PawPrint, Plus, Pencil, Trash2, Scale, History } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Animals() {
  const navigate = useNavigate();
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    identifier: "",
    weight_kg: "",
    notes: ""
  });

  const fetchAnimals = async () => {
    try {
      const response = await axios.get(`${API}/animals`);
      setAnimals(response.data);
    } catch (error) {
      toast.error("Erro ao carregar animais");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnimals();
  }, []);

  const resetForm = () => {
    setFormData({ name: "", identifier: "", weight_kg: "", notes: "" });
    setEditingAnimal(null);
  };

  const handleOpenDialog = (animal = null) => {
    if (animal) {
      setEditingAnimal(animal);
      setFormData({
        name: animal.name,
        identifier: animal.identifier,
        weight_kg: animal.weight_kg.toString(),
        notes: animal.notes || ""
      });
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.identifier || !formData.weight_kg) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    const payload = {
      ...formData,
      weight_kg: parseFloat(formData.weight_kg)
    };

    try {
      if (editingAnimal) {
        await axios.put(`${API}/animals/${editingAnimal.id}`, payload);
        toast.success("Animal atualizado com sucesso!");
      } else {
        await axios.post(`${API}/animals`, payload);
        toast.success("Animal cadastrado com sucesso!");
      }
      fetchAnimals();
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(editingAnimal ? "Erro ao atualizar animal" : "Erro ao cadastrar animal");
    }
  };

  const handleDelete = async (animalId) => {
    try {
      await axios.delete(`${API}/animals/${animalId}`);
      toast.success("Animal removido com sucesso!");
      fetchAnimals();
    } catch (error) {
      toast.error("Erro ao remover animal");
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <PawPrint className="w-8 h-8 text-primary" />
            Animais
          </h1>
          <p className="text-muted-foreground mt-1">
            Gerencie o cadastro de tamanduás
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="btn-primary rounded-xl gap-2"
              onClick={() => handleOpenDialog()}
              data-testid="add-animal-btn"
            >
              <Plus className="w-5 h-5" />
              Novo Animal
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border" aria-describedby="animal-dialog-description">
            <DialogHeader>
              <DialogTitle className="text-xl">
                {editingAnimal ? "Editar Animal" : "Cadastrar Animal"}
              </DialogTitle>
              <p id="animal-dialog-description" className="text-sm text-muted-foreground">
                {editingAnimal ? "Atualize os dados do animal" : "Preencha os dados para cadastrar um novo tamanduá"}
              </p>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  data-testid="animal-name-input"
                  placeholder="Ex: Bandeira"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-muted border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="identifier">Identificação *</Label>
                <Input
                  id="identifier"
                  data-testid="animal-identifier-input"
                  placeholder="Ex: TAM-001"
                  value={formData.identifier}
                  onChange={(e) => setFormData({ ...formData, identifier: e.target.value })}
                  className="bg-muted border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">Peso (kg) *</Label>
                <Input
                  id="weight"
                  data-testid="animal-weight-input"
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="Ex: 25.5"
                  value={formData.weight_kg}
                  onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                  className="bg-muted border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Observações</Label>
                <Input
                  id="notes"
                  data-testid="animal-notes-input"
                  placeholder="Observações adicionais..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="bg-muted border-border"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  className="btn-primary flex-1"
                  data-testid="save-animal-btn"
                >
                  {editingAnimal ? "Atualizar" : "Cadastrar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Animals List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="bg-card border-border animate-pulse">
              <CardContent className="p-6 h-40" />
            </Card>
          ))}
        </div>
      ) : animals.length === 0 ? (
        <Card className="bg-card border-border" data-testid="no-animals-message">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <PawPrint className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">Nenhum animal cadastrado</h3>
            <p className="text-muted-foreground mb-4">
              Cadastre seu primeiro tamanduá para começar os cálculos.
            </p>
            <Button 
              className="btn-primary rounded-xl gap-2"
              onClick={() => handleOpenDialog()}
            >
              <Plus className="w-5 h-5" />
              Cadastrar Animal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
          {animals.map((animal) => (
            <Card 
              key={animal.id} 
              className="bg-card border-border card-hover"
              data-testid={`animal-card-${animal.id}`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                      <PawPrint className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{animal.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{animal.identifier}</p>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                  <Scale className="w-5 h-5 text-primary" />
                  <span className="text-muted-foreground">Peso:</span>
                  <span className="font-mono font-bold text-lg">{animal.weight_kg} kg</span>
                </div>
                
                {animal.notes && (
                  <p className="text-sm text-muted-foreground">{animal.notes}</p>
                )}

                <div className="flex gap-2 pt-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1 gap-2"
                    onClick={() => navigate(`/animais/${animal.id}/historico`)}
                    data-testid={`history-animal-${animal.id}`}
                  >
                    <History className="w-4 h-4" />
                    Histórico
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2"
                    onClick={() => handleOpenDialog(animal)}
                    data-testid={`edit-animal-${animal.id}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-destructive hover:bg-destructive/10"
                        data-testid={`delete-animal-${animal.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-card border-border">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                        <AlertDialogDescription>
                          Tem certeza que deseja remover {animal.name}? Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => handleDelete(animal.id)}
                        >
                          Remover
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
