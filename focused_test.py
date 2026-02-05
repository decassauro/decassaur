#!/usr/bin/env python3
"""
Focused test for the specific requirements from the review request
"""

import requests
import json
from datetime import datetime

BASE_URL = "https://dev-continuation-26.preview.emergentagent.com/api"

def log(message: str, level: str = "INFO"):
    """Log test messages with timestamp"""
    timestamp = datetime.now().strftime("%H:%M:%S")
    print(f"[{timestamp}] {level}: {message}")

def test_review_requirements():
    """Test the exact requirements from the review request"""
    
    log("🚀 Testing Tamanduá Nutri Backend - Review Requirements")
    
    # Step 1: Create animal
    log("📋 Step 1: Creating animal via POST /api/animals")
    animal_data = {
        "name": "Teste Animal",
        "identifier": "T001",
        "weight_kg": 25.0
    }
    
    response = requests.post(f"{BASE_URL}/animals", json=animal_data, timeout=10)
    if response.status_code != 200:
        log(f"❌ Failed to create animal: {response.status_code} - {response.text}", "ERROR")
        return False
    
    animal = response.json()
    animal_id = animal.get("id")
    log(f"✅ Animal created successfully with ID: {animal_id}")
    
    # Step 2: Calculate full diet
    log("📋 Step 2: Testing POST /api/calculate/full-diet")
    diet_data = {
        "animal_id": animal_id,
        "weight_kg": 25.0,
        "activity_factor": "adulto",
        "energy_distribution": {
            "sucedaneo_pct": 0,
            "papa_pct": 50,
            "leite_cabra_pct": 20,
            "petmilk_pct": 0,
            "racao_tamandua_pct": 30,
            "racao_gato_pct": 0
        },
        "diet_breakdown": {
            "receitas": [
                {"nome": "Papa de Tamanduá", "volume_ml": 279, "kcal": 274},
                {"nome": "Leite de Cabra", "volume_ml": 41, "kcal": 110}
            ],
            "racoes": [
                {"nome": "Ração de Tamanduá", "gramas": 50.7, "kcal": 164}
            ]
        }
    }
    
    response = requests.post(f"{BASE_URL}/calculate/full-diet", json=diet_data, timeout=10)
    if response.status_code != 200:
        log(f"❌ Failed to calculate diet: {response.status_code} - {response.text}", "ERROR")
        return False
    
    calculation = response.json()
    calculation_id = calculation.get("id")
    log(f"✅ Diet calculation successful with ID: {calculation_id}")
    
    # Verify diet_breakdown was saved
    saved_breakdown = calculation.get("diet_breakdown")
    if not saved_breakdown:
        log("❌ Diet breakdown not saved in calculation", "ERROR")
        return False
    
    log("✅ Diet breakdown saved in calculation")
    
    # Verify structure
    if "receitas" not in saved_breakdown or "racoes" not in saved_breakdown:
        log("❌ Diet breakdown missing receitas or racoes", "ERROR")
        return False
    
    receitas = saved_breakdown["receitas"]
    racoes = saved_breakdown["racoes"]
    log(f"✅ Diet breakdown structure correct: {len(receitas)} receitas, {len(racoes)} rações")
    
    # Step 3: Verify in history
    log("📋 Step 3: Testing GET /api/history")
    response = requests.get(f"{BASE_URL}/history", timeout=10)
    if response.status_code != 200:
        log(f"❌ Failed to get history: {response.status_code} - {response.text}", "ERROR")
        return False
    
    history = response.json()
    log(f"✅ History retrieved: {len(history)} calculations")
    
    # Find our calculation in history
    found_calc = None
    for calc in history:
        if calc.get("id") == calculation_id:
            found_calc = calc
            break
    
    if not found_calc:
        log("❌ Calculation not found in history", "ERROR")
        return False
    
    log("✅ Calculation found in history")
    
    # Verify diet_breakdown is preserved in history
    history_breakdown = found_calc.get("diet_breakdown")
    if not history_breakdown:
        log("❌ Diet breakdown not preserved in history", "ERROR")
        return False
    
    log("✅ Diet breakdown preserved in history")
    
    # Verify content matches
    if ("receitas" in history_breakdown and "racoes" in history_breakdown and
        len(history_breakdown["receitas"]) == len(receitas) and
        len(history_breakdown["racoes"]) == len(racoes)):
        log("✅ Diet breakdown content matches in history")
    else:
        log("❌ Diet breakdown content mismatch in history", "ERROR")
        return False
    
    # Cleanup
    log("🧹 Cleaning up test data")
    requests.delete(f"{BASE_URL}/history/{calculation_id}", timeout=10)
    requests.delete(f"{BASE_URL}/animals/{animal_id}", timeout=10)
    log("✅ Cleanup completed")
    
    return True

if __name__ == "__main__":
    success = test_review_requirements()
    if success:
        log("🎉 All review requirements passed!")
        exit(0)
    else:
        log("❌ Some requirements failed", "ERROR")
        exit(1)