from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import List, Dict, Optional, Literal
import uuid
from datetime import datetime, timezone
import math


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ============================================
# BANCO DE DADOS DE ALIMENTOS
# ============================================

FOODS_DATABASE = {
    "proteins": [
        {
            "id": "chicken_breast_raw",
            "name": "Peito de frango cru sem pele",
            "kcal_per_100g": 119,
            "category": "protein",
            "suitable_for": ["canid", "felid"]
        },
        {
            "id": "chicken_breast_cooked",
            "name": "Peito de frango cozido sem pele",
            "kcal_per_100g": 163,
            "category": "protein",
            "suitable_for": ["canid", "felid"]
        },
        {
            "id": "chicken_neck_raw",
            "name": "Pescoço de frango cru",
            "kcal_per_100g": 179,
            "category": "protein",
            "suitable_for": ["canid", "felid"]
        },
        {
            "id": "beef_ground",
            "name": "Carne bovina moída",
            "kcal_per_100g": 220,
            "category": "protein",
            "suitable_for": ["canid", "felid"]
        }
    ],
    "fruits": [
        {
            "id": "fruit_salad",
            "name": "Salada de frutas cruas (mix)",
            "kcal_per_100g": 70,
            "category": "fruit",
            "suitable_for": ["canid"]
        }
    ],
    "supplements": [
        {
            "id": "pet_milk",
            "name": "Pet Milk (substituto do leite)",
            "kcal_per_gram": 5.3,
            "category": "supplement",
            "suitable_for": ["canid", "felid"],
            "unit": "grams_powder"
        }
    ]
}

ACTIVITY_FACTORS = {
    "low": 1.4,
    "moderate": 1.6,
    "active": 2.0,
    "puppy": 2.5
}


# ============================================
# MODELOS PYDANTIC
# ============================================

class FoodItem(BaseModel):
    food_id: str
    amount_grams: float = Field(gt=0)

class NutritionCalculationRequest(BaseModel):
    species: Literal["canid", "felid"]
    weight_kg: float = Field(gt=0)
    life_stage: Literal["puppy", "adult"]
    activity_level: Literal["low", "moderate", "active"]
    foods: List[FoodItem]

    @field_validator('foods')
    @classmethod
    def validate_foods_not_empty(cls, v):
        if not v:
            raise ValueError('Pelo menos um alimento deve ser selecionado')
        return v

class FoodCalculation(BaseModel):
    food_id: str
    food_name: str
    amount_grams: float
    kcal_provided: float
    percentage: float

class NutritionCalculationResponse(BaseModel):
    rer: float
    mer: float
    total_kcal_intake: float
    energy_balance: float
    balance_percentage: float
    balance_status: Literal["deficit", "adequate", "excess"]
    foods_breakdown: List[FoodCalculation]
    adjustment_suggestion: str

class PortionAdjustmentRequest(BaseModel):
    species: Literal["canid", "felid"]
    foods: List[FoodItem]
    target_kcal: float = Field(gt=0)

class PortionAdjustmentResponse(BaseModel):
    adjusted_foods: List[FoodCalculation]
    total_kcal: float
    adjustment_made: bool


# ============================================
# FUNÇÕES DE CÁLCULO
# ============================================

def calculate_rer(weight_kg: float) -> float:
    """Calcula Resting Energy Requirement"""
    return 70 * math.pow(weight_kg, 0.75)

def calculate_mer(rer: float, life_stage: str, activity_level: str) -> float:
    """Calcula Maintenance Energy Requirement"""
    if life_stage == "puppy":
        return rer * ACTIVITY_FACTORS["puppy"]
    return rer * ACTIVITY_FACTORS[activity_level]

def get_food_by_id(food_id: str) -> Optional[Dict]:
    """Busca alimento por ID em todas as categorias"""
    for category in FOODS_DATABASE.values():
        for food in category:
            if food["id"] == food_id:
                return food
    return None

def validate_food_for_species(food_id: str, species: str) -> bool:
    """Valida se o alimento é adequado para a espécie"""
    food = get_food_by_id(food_id)
    if not food:
        return False
    return species in food["suitable_for"]

def calculate_food_calories(food_id: str, amount_grams: float) -> float:
    """Calcula calorias de um alimento"""
    food = get_food_by_id(food_id)
    if not food:
        return 0
    
    if "kcal_per_100g" in food:
        return (food["kcal_per_100g"] / 100) * amount_grams
    elif "kcal_per_gram" in food:
        return food["kcal_per_gram"] * amount_grams
    return 0

def generate_adjustment_suggestion(balance_percentage: float, mer: float, total_intake: float) -> str:
    """Gera sugestão de ajuste alimentar"""
    diff = mer - total_intake
    
    if balance_percentage < -10:
        return f"Excesso calórico de {abs(diff):.1f} kcal/dia. Recomenda-se reduzir as porções em {abs(balance_percentage):.1f}% para alcançar o equilíbrio energético."
    elif balance_percentage > 10:
        return f"Déficit calórico de {diff:.1f} kcal/dia. Recomenda-se aumentar as porções em {balance_percentage:.1f}% para atender às necessidades energéticas."
    else:
        return "Dieta balanceada! A ingestão calórica está adequada às necessidades energéticas do animal."


# ============================================
# ENDPOINTS
# ============================================

@api_router.get("/")
async def root():
    return {"message": "WildNutri Calc API - Sistema de Cálculo Nutricional Veterinário"}

@api_router.get("/foods")
async def get_foods(species: Optional[str] = None):
    """Retorna todos os alimentos disponíveis, opcionalmente filtrados por espécie"""
    all_foods = []
    
    for category, foods in FOODS_DATABASE.items():
        for food in foods:
            if species is None or species in food["suitable_for"]:
                all_foods.append(food)
    
    return {
        "foods": all_foods,
        "categories": {
            "proteins": [f for f in all_foods if f["category"] == "protein"],
            "fruits": [f for f in all_foods if f["category"] == "fruit"],
            "supplements": [f for f in all_foods if f["category"] == "supplement"]
        }
    }

@api_router.post("/calculate", response_model=NutritionCalculationResponse)
async def calculate_nutrition(request: NutritionCalculationRequest):
    """Calcula necessidades energéticas e compara com ingestão"""
    
    # Validar que todos os alimentos são adequados para a espécie
    for food_item in request.foods:
        if not validate_food_for_species(food_item.food_id, request.species):
            food = get_food_by_id(food_item.food_id)
            food_name = food["name"] if food else food_item.food_id
            raise HTTPException(
                status_code=400,
                detail=f"Alimento '{food_name}' não é adequado para {request.species}. Felinos são carnívoros estritos e não podem consumir frutas."
            )
    
    # Calcular RER e MER
    rer = calculate_rer(request.weight_kg)
    mer = calculate_mer(rer, request.life_stage, request.activity_level)
    
    # Calcular calorias de cada alimento
    foods_breakdown = []
    total_kcal = 0
    
    for food_item in request.foods:
        food = get_food_by_id(food_item.food_id)
        if not food:
            raise HTTPException(status_code=404, detail=f"Alimento {food_item.food_id} não encontrado")
        
        kcal = calculate_food_calories(food_item.food_id, food_item.amount_grams)
        total_kcal += kcal
    
    # Calcular porcentagens
    for food_item in request.foods:
        food = get_food_by_id(food_item.food_id)
        kcal = calculate_food_calories(food_item.food_id, food_item.amount_grams)
        percentage = (kcal / total_kcal * 100) if total_kcal > 0 else 0
        
        foods_breakdown.append(FoodCalculation(
            food_id=food_item.food_id,
            food_name=food["name"],
            amount_grams=food_item.amount_grams,
            kcal_provided=kcal,
            percentage=percentage
        ))
    
    # Calcular balanço energético
    energy_balance = total_kcal - mer
    balance_percentage = (energy_balance / mer * 100) if mer > 0 else 0
    
    if balance_percentage < -10:
        balance_status = "deficit"
    elif balance_percentage > 10:
        balance_status = "excess"
    else:
        balance_status = "adequate"
    
    adjustment_suggestion = generate_adjustment_suggestion(balance_percentage, mer, total_kcal)
    
    return NutritionCalculationResponse(
        rer=rer,
        mer=mer,
        total_kcal_intake=total_kcal,
        energy_balance=energy_balance,
        balance_percentage=balance_percentage,
        balance_status=balance_status,
        foods_breakdown=foods_breakdown,
        adjustment_suggestion=adjustment_suggestion
    )

@api_router.post("/adjust-portions", response_model=PortionAdjustmentResponse)
async def adjust_portions(request: PortionAdjustmentRequest):
    """Ajusta as porções de alimentos mantendo as porcentagens e atingindo calorias alvo"""
    
    # Calcular calorias atuais totais
    current_total_kcal = 0
    food_percentages = []
    
    for food_item in request.foods:
        kcal = calculate_food_calories(food_item.food_id, food_item.amount_grams)
        current_total_kcal += kcal
        food_percentages.append({
            "food_item": food_item,
            "current_kcal": kcal
        })
    
    if current_total_kcal == 0:
        raise HTTPException(status_code=400, detail="Nenhuma caloria calculada")
    
    # Calcular fator de escala
    scale_factor = request.target_kcal / current_total_kcal
    
    # Ajustar cada alimento proporcionalmente
    adjusted_foods = []
    total_adjusted_kcal = 0
    
    for item in food_percentages:
        food = get_food_by_id(item["food_item"].food_id)
        if not food:
            continue
        
        new_amount = item["food_item"].amount_grams * scale_factor
        new_kcal = calculate_food_calories(item["food_item"].food_id, new_amount)
        total_adjusted_kcal += new_kcal
        percentage = (new_kcal / request.target_kcal * 100) if request.target_kcal > 0 else 0
        
        adjusted_foods.append(FoodCalculation(
            food_id=item["food_item"].food_id,
            food_name=food["name"],
            amount_grams=round(new_amount, 1),
            kcal_provided=round(new_kcal, 1),
            percentage=round(percentage, 1)
        ))
    
    return PortionAdjustmentResponse(
        adjusted_foods=adjusted_foods,
        total_kcal=round(total_adjusted_kcal, 1),
        adjustment_made=abs(scale_factor - 1.0) > 0.01
    )


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()