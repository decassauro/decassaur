from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import math

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Constants
K_CONSTANT = 49
BODY_TEMP = 35

ACTIVITY_FACTORS = {
    "adulto": 1,
    "manutencao": 2,
    "jovem_doente": 3
}

# Fixed ingredient values (kcal per gram or ml)
INGREDIENTS = {
    "racao_tamandua": {"name": "Ração de Tamanduá", "kcal_per_100g": 324, "kcal_per_g": 3.24, "unit": "g"},
    "racao_gato": {"name": "Ração de Gato", "kcal_per_100g": 373, "kcal_per_g": 3.73, "unit": "g"},
    "leite_cabra": {"name": "Leite de Cabra (concentrado)", "kcal_per_100g": 530, "kcal_per_g": 5.30, "unit": "g"},
    "petmilk": {"name": "PetMilk (concentrado)", "kcal_per_100g": 527.3, "kcal_per_g": 5.27, "unit": "g"},
    "agua": {"name": "Água", "kcal_per_100g": 0, "kcal_per_g": 0, "unit": "ml"},
    "leite_po": {"name": "Leite em pó", "kcal_per_100g": 500, "kcal_per_g": 5.0, "unit": "g"},
    "creme_leite": {"name": "Creme de leite", "kcal_per_100g": 172, "kcal_per_g": 1.72, "unit": "g"},
    "ovo_cru": {"name": "Ovo cru", "kcal_per_unit": 81, "unit": "un"},
    "aminomix": {"name": "Aminomix", "kcal_per_100g": 0, "kcal_per_g": 0, "unit": "g"},
    "banana": {"name": "Banana", "kcal_per_100g": 89, "kcal_per_g": 0.89, "unit": "g"},
    "mamao": {"name": "Mamão", "kcal_per_100g": 43, "kcal_per_g": 0.43, "unit": "g"},
    "beterraba": {"name": "Beterraba", "kcal_per_100g": 43, "kcal_per_g": 0.43, "unit": "g"},
    "terra_cupim": {"name": "Terra de cupim", "kcal_per_100g": 0, "kcal_per_g": 0, "unit": "g"},
    "coracao_bovino": {"name": "Coração bovino", "kcal_per_100g": 167, "kcal_per_g": 1.67, "unit": "g"},
    "nutralife": {"name": "Nutralife", "kcal_per_100g": 600, "kcal_per_g": 6.0, "unit": "g"},
}

# Pre-registered recipes (editable)
RECIPES = {
    "sucedaneo": {
        "id": "sucedaneo",
        "name": "Sucedâneo (09/01/2026)",
        "total_kcal": 1079,
        "volume_ml": 700,
        "ingredients": [
            {"key": "agua", "name": "Água", "quantity": 400, "unit": "ml", "kcal": 0, "editable": True},
            {"key": "leite_po", "name": "Leite em pó", "quantity": 150, "unit": "g", "kcal": 750, "kcal_per_unit": 5.0, "editable": True},
            {"key": "creme_leite", "name": "Creme de leite", "quantity": 50, "unit": "g", "kcal": 86, "kcal_per_unit": 1.72, "editable": True},
            {"key": "ovo_cru", "name": "Ovo cru", "quantity": 3, "unit": "un", "kcal": 243, "kcal_per_unit": 81, "editable": True},
            {"key": "aminomix", "name": "Aminomix", "quantity": 10, "unit": "g", "kcal": 0, "kcal_per_unit": 0, "editable": True},
        ]
    },
    "papa_tamandua": {
        "id": "papa_tamandua",
        "name": "Papa de Tamanduá (2025/391)",
        "total_kcal": 1409,
        "volume_ml": 1249,
        "ingredients": [
            {"key": "agua", "name": "Água", "quantity": 600, "unit": "ml", "kcal": 0, "kcal_per_unit": 0, "editable": True},
            {"key": "banana", "name": "Banana", "quantity": 200, "unit": "g", "kcal": 178, "kcal_per_unit": 0.89, "editable": True},
            {"key": "mamao", "name": "Mamão", "quantity": 100, "unit": "g", "kcal": 43, "kcal_per_unit": 0.43, "editable": True},
            {"key": "beterraba", "name": "Beterraba", "quantity": 60, "unit": "g", "kcal": 26, "kcal_per_unit": 0.43, "editable": True},
            {"key": "racao_tamandua", "name": "Ração de tamanduá", "quantity": 150, "unit": "g", "kcal": 486, "kcal_per_unit": 3.24, "editable": True},
            {"key": "terra_cupim", "name": "Terra de cupim", "quantity": 30, "unit": "g", "kcal": 0, "kcal_per_unit": 0, "editable": True},
            {"key": "coracao_bovino", "name": "Coração bovino", "quantity": 60, "unit": "g", "kcal": 100, "kcal_per_unit": 1.67, "editable": True},
            {"key": "ovo_cru", "name": "Ovo cru", "quantity": 4, "unit": "un", "kcal": 324, "kcal_per_unit": 81, "editable": True},
            {"key": "nutralife", "name": "Nutralife", "quantity": 44, "unit": "g", "kcal": 264, "kcal_per_unit": 6.0, "editable": True},
            {"key": "aminomix", "name": "Aminomix", "quantity": 5, "unit": "g", "kcal": 0, "kcal_per_unit": 0, "editable": True},
        ]
    },
    "leite_cabra": {
        "id": "leite_cabra",
        "name": "Leite de Cabra Diluído",
        "total_kcal": 530,
        "volume_ml": 200,
        "ingredients": [
            {"key": "leite_cabra", "name": "Leite de cabra (pó)", "quantity": 100, "unit": "g", "kcal": 530, "kcal_per_unit": 5.30, "editable": True},
            {"key": "agua", "name": "Água", "quantity": 100, "unit": "ml", "kcal": 0, "kcal_per_unit": 0, "editable": True},
        ]
    },
    "petmilk": {
        "id": "petmilk",
        "name": "PetMilk Diluído",
        "total_kcal": 527.3,
        "volume_ml": 200,
        "ingredients": [
            {"key": "petmilk", "name": "PetMilk (pó)", "quantity": 100, "unit": "g", "kcal": 527.3, "kcal_per_unit": 5.273, "editable": True},
            {"key": "agua", "name": "Água", "quantity": 100, "unit": "ml", "kcal": 0, "kcal_per_unit": 0, "editable": True},
        ]
    }
}

# Models
class WeightRecord(BaseModel):
    weight_kg: float
    date: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    notes: Optional[str] = ""

class AnimalCreate(BaseModel):
    name: str
    identifier: str
    weight_kg: float
    notes: Optional[str] = ""

class Animal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    identifier: str
    weight_kg: float
    notes: Optional[str] = ""
    weight_history: List[dict] = Field(default_factory=list)
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AnimalUpdate(BaseModel):
    name: Optional[str] = None
    identifier: Optional[str] = None
    weight_kg: Optional[float] = None
    notes: Optional[str] = None

class WeightUpdate(BaseModel):
    weight_kg: float
    notes: Optional[str] = ""

class CalculationCreate(BaseModel):
    animal_id: str
    weight_kg: float
    activity_factor: str
    energy_distribution: dict
    custom_recipes: Optional[dict] = None  # Custom ingredient modifications
    diet_breakdown: Optional[dict] = None  # Breakdown from frontend: { receitas: [], racoes: [] }

class Calculation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    animal_id: str
    animal_name: str
    weight_kg: float
    activity_factor: str
    activity_factor_value: int
    ned_kcal: float
    stomach_capacity_min_ml: float
    stomach_capacity_max_ml: float
    energy_distribution: dict
    diet_details: dict
    ingredient_breakdown: Optional[dict] = None  # Detailed breakdown per ingredient
    diet_breakdown: Optional[dict] = None  # New: { receitas: [{nome, volume_ml, kcal}], racoes: [{nome, gramas, kcal}] }
    total_volume_ml: float
    total_grams: Optional[float] = 0  # Total grams of rações
    volume_alert: bool
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Helper functions
def calculate_ned(weight_kg: float, activity_factor: int) -> float:
    """Calculate Daily Energy Requirement (NED)"""
    return K_CONSTANT * (weight_kg ** 0.75) * activity_factor

def calculate_stomach_capacity(weight_kg: float) -> tuple:
    """Calculate stomach capacity range (25-50 ml/kg)"""
    return (25 * weight_kg, 50 * weight_kg)

def calculate_milk_dilution(milk_type: str, milk_grams: float, water_ml: float) -> dict:
    """Calculate milk dilution nutritional values"""
    if milk_type not in INGREDIENTS:
        raise HTTPException(status_code=400, detail=f"Tipo de leite '{milk_type}' não encontrado")
    
    ingredient = INGREDIENTS[milk_type]
    total_kcal = milk_grams * ingredient["kcal_per_g"]
    total_volume_ml = milk_grams + water_ml  # Assuming 1g ≈ 1ml for milk powder
    density_kcal_ml = total_kcal / total_volume_ml if total_volume_ml > 0 else 0
    
    return {
        "milk_type": milk_type,
        "milk_name": ingredient["name"],
        "milk_grams": milk_grams,
        "water_ml": water_ml,
        "total_kcal": round(total_kcal, 1),
        "total_volume_ml": round(total_volume_ml, 1),
        "density_kcal_ml": round(density_kcal_ml, 2)
    }

def scale_recipe(recipe: dict, target_kcal: float, custom_ingredients: dict = None) -> dict:
    """Scale a recipe to match target calories with optional custom ingredients"""
    # Use custom ingredients if provided, otherwise use default
    ingredients = recipe["ingredients"]
    
    # Calculate base recipe totals
    base_kcal = sum(ing["kcal"] for ing in ingredients)
    if base_kcal == 0:
        base_kcal = recipe["total_kcal"]
    
    scale_factor = target_kcal / base_kcal if base_kcal > 0 else 0
    
    scaled_ingredients = []
    total_volume = 0
    total_kcal = 0
    
    for ing in ingredients:
        # Check if there's a custom quantity for this ingredient
        custom_qty = None
        if custom_ingredients and ing["key"] in custom_ingredients:
            custom_qty = custom_ingredients[ing["key"]]
        
        base_qty = custom_qty if custom_qty is not None else ing["quantity"]
        scaled_qty = base_qty * scale_factor
        
        # Calculate kcal based on unit type
        if ing["unit"] == "un":
            scaled_kcal = scaled_qty * ing.get("kcal_per_unit", 81)  # Default 81 for eggs
        else:
            scaled_kcal = scaled_qty * ing.get("kcal_per_unit", 0)
        
        scaled_ingredients.append({
            "key": ing["key"],
            "name": ing.get("name", ing["key"]),
            "quantity": round(scaled_qty, 1),
            "unit": ing["unit"],
            "kcal": round(scaled_kcal, 1)
        })
        
        # Add to volume (ml for liquids, g approximated as ml for solids)
        if ing["unit"] in ["ml", "g"]:
            total_volume += scaled_qty
        elif ing["unit"] == "un":
            total_volume += scaled_qty * 50  # Estimate 50ml per egg
        
        total_kcal += scaled_kcal
    
    return {
        "recipe_id": recipe["id"],
        "name": recipe["name"],
        "scale_factor": round(scale_factor, 3),
        "target_kcal": round(target_kcal, 1),
        "actual_kcal": round(total_kcal, 1),
        "total_volume_ml": round(total_volume, 1),
        "ingredients": scaled_ingredients
    }

# Animal endpoints
@api_router.post("/animals", response_model=Animal)
async def create_animal(animal_data: AnimalCreate):
    animal_dict = animal_data.model_dump()
    # Add initial weight to history
    initial_weight = {
        "weight_kg": animal_dict["weight_kg"],
        "date": datetime.now(timezone.utc).isoformat(),
        "notes": "Peso inicial"
    }
    animal_dict["weight_history"] = [initial_weight]
    animal = Animal(**animal_dict)
    doc = animal.model_dump()
    await db.animals.insert_one(doc)
    return animal

@api_router.get("/animals", response_model=List[Animal])
async def get_animals():
    animals = await db.animals.find({}, {"_id": 0}).to_list(1000)
    return animals

@api_router.get("/animals/{animal_id}", response_model=Animal)
async def get_animal(animal_id: str):
    animal = await db.animals.find_one({"id": animal_id}, {"_id": 0})
    if not animal:
        raise HTTPException(status_code=404, detail="Animal não encontrado")
    return animal

@api_router.put("/animals/{animal_id}", response_model=Animal)
async def update_animal(animal_id: str, animal_data: AnimalUpdate):
    update_dict = {k: v for k, v in animal_data.model_dump().items() if v is not None}
    if not update_dict:
        raise HTTPException(status_code=400, detail="Nenhum dado para atualizar")
    
    # If weight is being updated, add to history
    if "weight_kg" in update_dict:
        current_animal = await db.animals.find_one({"id": animal_id}, {"_id": 0})
        if current_animal and current_animal.get("weight_kg") != update_dict["weight_kg"]:
            weight_record = {
                "weight_kg": update_dict["weight_kg"],
                "date": datetime.now(timezone.utc).isoformat(),
                "notes": "Atualização de peso"
            }
            await db.animals.update_one(
                {"id": animal_id},
                {"$push": {"weight_history": weight_record}}
            )
    
    update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.animals.update_one({"id": animal_id}, {"$set": update_dict})
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Animal não encontrado")
    
    animal = await db.animals.find_one({"id": animal_id}, {"_id": 0})
    return animal

@api_router.post("/animals/{animal_id}/weight")
async def add_weight_record(animal_id: str, weight_data: WeightUpdate):
    """Add a new weight record to animal's history"""
    animal = await db.animals.find_one({"id": animal_id}, {"_id": 0})
    if not animal:
        raise HTTPException(status_code=404, detail="Animal não encontrado")
    
    weight_record = {
        "weight_kg": weight_data.weight_kg,
        "date": datetime.now(timezone.utc).isoformat(),
        "notes": weight_data.notes or ""
    }
    
    await db.animals.update_one(
        {"id": animal_id},
        {
            "$set": {"weight_kg": weight_data.weight_kg, "updated_at": datetime.now(timezone.utc).isoformat()},
            "$push": {"weight_history": weight_record}
        }
    )
    
    updated_animal = await db.animals.find_one({"id": animal_id}, {"_id": 0})
    return updated_animal

@api_router.get("/animals/{animal_id}/history")
async def get_animal_history(animal_id: str):
    """Get complete history for an animal including weights and calculations"""
    animal = await db.animals.find_one({"id": animal_id}, {"_id": 0})
    if not animal:
        raise HTTPException(status_code=404, detail="Animal não encontrado")
    
    # Get calculations for this animal
    calculations = await db.calculations.find(
        {"animal_id": animal_id}, 
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Calculate weight changes
    weight_history = animal.get("weight_history", [])
    weight_changes = []
    
    for i, record in enumerate(weight_history):
        change = None
        if i > 0:
            prev_weight = weight_history[i-1]["weight_kg"]
            curr_weight = record["weight_kg"]
            change = curr_weight - prev_weight
        weight_changes.append({
            **record,
            "change": change,
            "change_pct": (change / weight_history[i-1]["weight_kg"] * 100) if change else None
        })
    
    return {
        "animal": animal,
        "weight_history": weight_changes,
        "calculations": calculations,
        "summary": {
            "total_calculations": len(calculations),
            "total_weight_records": len(weight_history),
            "initial_weight": weight_history[0]["weight_kg"] if weight_history else None,
            "current_weight": animal["weight_kg"],
            "total_weight_change": animal["weight_kg"] - weight_history[0]["weight_kg"] if weight_history else None
        }
    }

@api_router.delete("/animals/{animal_id}")
async def delete_animal(animal_id: str):
    result = await db.animals.delete_one({"id": animal_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Animal não encontrado")
    return {"message": "Animal removido com sucesso"}

# Constants endpoints
@api_router.get("/constants/ingredients")
async def get_ingredients():
    return INGREDIENTS

@api_router.get("/constants/recipes")
async def get_recipes():
    return RECIPES

@api_router.get("/constants/activity-factors")
async def get_activity_factors():
    return [
        {"key": "adulto", "label": "Adulto Saudável", "value": 1, "description": "Animal adulto em condições normais"},
        {"key": "manutencao", "label": "Manutenção", "value": 2, "description": "Animal em fase de manutenção"},
        {"key": "jovem_doente", "label": "Jovem / Doente", "value": 3, "description": "Filhote ou animal em recuperação"}
    ]

# Calculation endpoints
@api_router.post("/calculate/ned")
async def calculate_ned_endpoint(weight_kg: float, activity_factor: str):
    fa_value = ACTIVITY_FACTORS.get(activity_factor, 1)
    ned = calculate_ned(weight_kg, fa_value)
    stomach_min, stomach_max = calculate_stomach_capacity(weight_kg)
    
    return {
        "weight_kg": weight_kg,
        "activity_factor": activity_factor,
        "activity_factor_value": fa_value,
        "ned_kcal": round(ned, 1),
        "stomach_capacity_min_ml": round(stomach_min, 1),
        "stomach_capacity_max_ml": round(stomach_max, 1)
    }

@api_router.post("/calculate/milk-dilution")
async def calculate_milk_dilution_endpoint(milk_type: str, milk_grams: float, water_ml: float):
    return calculate_milk_dilution(milk_type, milk_grams, water_ml)

@api_router.post("/calculate/scale-recipe")
async def scale_recipe_endpoint(recipe_id: str, target_kcal: float):
    recipe = RECIPES.get(recipe_id)
    if not recipe:
        raise HTTPException(status_code=404, detail="Receita não encontrada")
    return scale_recipe(recipe, target_kcal)

@api_router.post("/calculate/full-diet", response_model=Calculation)
async def calculate_full_diet(calc_data: CalculationCreate):
    # Get animal info
    animal = await db.animals.find_one({"id": calc_data.animal_id}, {"_id": 0})
    if not animal:
        raise HTTPException(status_code=404, detail="Animal não encontrado")
    
    # Calculate NED
    fa_value = ACTIVITY_FACTORS.get(calc_data.activity_factor, 1)
    ned = calculate_ned(calc_data.weight_kg, fa_value)
    stomach_min, stomach_max = calculate_stomach_capacity(calc_data.weight_kg)
    
    # Process energy distribution
    diet_details = {}
    ingredient_breakdown = {"receitas_ml": [], "racoes_g": []}
    total_volume = 0
    
    distribution = calc_data.energy_distribution
    custom_recipes = calc_data.custom_recipes or {}
    
    # Process Sucedâneo
    if distribution.get("sucedaneo_pct", 0) > 0:
        target_kcal = ned * (distribution["sucedaneo_pct"] / 100)
        custom_ing = custom_recipes.get("sucedaneo", {})
        scaled = scale_recipe(RECIPES["sucedaneo"], target_kcal, custom_ing)
        diet_details["sucedaneo"] = scaled
        total_volume += scaled["total_volume_ml"]
        
        # Add to ingredient breakdown
        for ing in scaled["ingredients"]:
            ingredient_breakdown["receitas_ml"].append({
                "receita": "Sucedâneo",
                "ingrediente": ing["name"],
                "quantidade": ing["quantity"],
                "unidade": ing["unit"],
                "kcal": ing["kcal"]
            })
    
    # Process Papa
    if distribution.get("papa_pct", 0) > 0:
        target_kcal = ned * (distribution["papa_pct"] / 100)
        custom_ing = custom_recipes.get("papa_tamandua", {})
        scaled = scale_recipe(RECIPES["papa_tamandua"], target_kcal, custom_ing)
        diet_details["papa_tamandua"] = scaled
        total_volume += scaled["total_volume_ml"]
        
        for ing in scaled["ingredients"]:
            ingredient_breakdown["receitas_ml"].append({
                "receita": "Papa de Tamanduá",
                "ingrediente": ing["name"],
                "quantidade": ing["quantity"],
                "unidade": ing["unit"],
                "kcal": ing["kcal"]
            })
    
    # Process Leite de Cabra
    if distribution.get("leite_cabra_pct", 0) > 0:
        target_kcal = ned * (distribution["leite_cabra_pct"] / 100)
        custom_ing = custom_recipes.get("leite_cabra", {})
        scaled = scale_recipe(RECIPES["leite_cabra"], target_kcal, custom_ing)
        diet_details["leite_cabra"] = scaled
        total_volume += scaled["total_volume_ml"]
        
        for ing in scaled["ingredients"]:
            ingredient_breakdown["receitas_ml"].append({
                "receita": "Leite de Cabra",
                "ingrediente": ing["name"],
                "quantidade": ing["quantity"],
                "unidade": ing["unit"],
                "kcal": ing["kcal"]
            })
    
    # Process PetMilk
    if distribution.get("petmilk_pct", 0) > 0:
        target_kcal = ned * (distribution["petmilk_pct"] / 100)
        custom_ing = custom_recipes.get("petmilk", {})
        scaled = scale_recipe(RECIPES["petmilk"], target_kcal, custom_ing)
        diet_details["petmilk"] = scaled
        total_volume += scaled["total_volume_ml"]
        
        for ing in scaled["ingredients"]:
            ingredient_breakdown["receitas_ml"].append({
                "receita": "PetMilk",
                "ingrediente": ing["name"],
                "quantidade": ing["quantity"],
                "unidade": ing["unit"],
                "kcal": ing["kcal"]
            })
    
    # Process rations (show in grams)
    if distribution.get("racao_tamandua_pct", 0) > 0:
        target_kcal = ned * (distribution["racao_tamandua_pct"] / 100)
        grams = target_kcal / INGREDIENTS["racao_tamandua"]["kcal_per_g"]
        diet_details["racao_tamandua"] = {
            "name": "Ração de Tamanduá",
            "target_kcal": round(target_kcal, 1),
            "grams": round(grams, 1)
        }
        ingredient_breakdown["racoes_g"].append({
            "ingrediente": "Ração de Tamanduá",
            "quantidade": round(grams, 1),
            "unidade": "g",
            "kcal": round(target_kcal, 1)
        })
        total_volume += grams
    
    if distribution.get("racao_gato_pct", 0) > 0:
        target_kcal = ned * (distribution["racao_gato_pct"] / 100)
        grams = target_kcal / INGREDIENTS["racao_gato"]["kcal_per_g"]
        diet_details["racao_gato"] = {
            "name": "Ração de Gato",
            "target_kcal": round(target_kcal, 1),
            "grams": round(grams, 1)
        }
        ingredient_breakdown["racoes_g"].append({
            "ingrediente": "Ração de Gato",
            "quantidade": round(grams, 1),
            "unidade": "g",
            "kcal": round(target_kcal, 1)
        })
        total_volume += grams
    
    # Check volume alert
    volume_alert = total_volume > stomach_max
    
    # Calculate total grams from rações
    total_grams = 0
    if "racao_tamandua" in diet_details:
        total_grams += diet_details["racao_tamandua"].get("grams", 0)
    if "racao_gato" in diet_details:
        total_grams += diet_details["racao_gato"].get("grams", 0)
    
    # Create calculation record
    calculation = Calculation(
        animal_id=calc_data.animal_id,
        animal_name=animal["name"],
        weight_kg=calc_data.weight_kg,
        activity_factor=calc_data.activity_factor,
        activity_factor_value=fa_value,
        ned_kcal=round(ned, 1),
        stomach_capacity_min_ml=round(stomach_min, 1),
        stomach_capacity_max_ml=round(stomach_max, 1),
        energy_distribution=distribution,
        diet_details=diet_details,
        ingredient_breakdown=ingredient_breakdown,
        diet_breakdown=calc_data.diet_breakdown,  # Save the frontend breakdown
        total_volume_ml=round(total_volume, 1),
        total_grams=round(total_grams, 1),
        volume_alert=volume_alert
    )
    
    # Save to history
    doc = calculation.model_dump()
    await db.calculations.insert_one(doc)
    
    return calculation

# History endpoints
@api_router.get("/history", response_model=List[Calculation])
async def get_history(animal_id: Optional[str] = None, limit: int = 50):
    query = {}
    if animal_id:
        query["animal_id"] = animal_id
    
    calculations = await db.calculations.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return calculations

@api_router.delete("/history/{calculation_id}")
async def delete_calculation(calculation_id: str):
    result = await db.calculations.delete_one({"id": calculation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cálculo não encontrado")
    return {"message": "Cálculo removido com sucesso"}

@api_router.delete("/history")
async def clear_history(animal_id: Optional[str] = None):
    query = {}
    if animal_id:
        query["animal_id"] = animal_id
    
    result = await db.calculations.delete_many(query)
    return {"message": f"{result.deleted_count} cálculos removidos"}

# Root endpoint
@api_router.get("/")
async def root():
    return {"message": "Tamanduá Nutri API - Sistema de Manejo Nutricional"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
