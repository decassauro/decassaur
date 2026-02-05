#!/usr/bin/env python3
"""
Backend API Testing for Tamanduá Nutri - Anteater Nutritional Management System
Tests all CRUD operations, calculations, and data persistence
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class TamanduaNutriTester:
    def __init__(self, base_url="https://dev-continuation-26.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.created_animal_id = None
        self.created_calculation_id = None

    def log(self, message: str, level: str = "INFO"):
        """Log test messages with timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, params: Optional[Dict] = None) -> tuple:
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, params=params, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}")
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "ERROR")
                if response.text:
                    self.log(f"Response: {response.text[:200]}", "ERROR")

            try:
                response_data = response.json() if response.text else {}
            except:
                response_data = {"raw_response": response.text}

            return success, response_data

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}", "ERROR")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        success, response = self.run_test(
            "API Root",
            "GET",
            "",
            200
        )
        if success and "message" in response:
            self.log(f"API Message: {response['message']}")
        return success

    def test_constants_endpoints(self):
        """Test all constants endpoints"""
        endpoints = [
            ("Activity Factors", "constants/activity-factors"),
            ("Ingredients", "constants/ingredients"),
            ("Recipes", "constants/recipes")
        ]
        
        all_passed = True
        for name, endpoint in endpoints:
            success, response = self.run_test(name, "GET", endpoint, 200)
            if success:
                if "activity-factors" in endpoint and isinstance(response, list):
                    self.log(f"Found {len(response)} activity factors")
                elif "ingredients" in endpoint and isinstance(response, dict):
                    self.log(f"Found {len(response)} ingredients")
                elif "recipes" in endpoint and isinstance(response, dict):
                    self.log(f"Found {len(response)} recipes")
            all_passed = all_passed and success
        
        return all_passed

    def test_animal_crud(self):
        """Test complete animal CRUD operations"""
        # Create animal with specific test data from review request
        animal_data = {
            "name": "Teste Animal",
            "identifier": "T001", 
            "weight_kg": 25.0,
            "notes": "Animal de teste para validação do sistema"
        }
        
        success, response = self.run_test(
            "Create Animal",
            "POST",
            "animals",
            200,
            data=animal_data
        )
        
        if not success:
            return False
        
        self.created_animal_id = response.get("id")
        if not self.created_animal_id:
            self.log("❌ No animal ID returned from creation", "ERROR")
            return False
        
        self.log(f"Created animal with ID: {self.created_animal_id}")

        # Get all animals
        success, response = self.run_test(
            "Get All Animals",
            "GET",
            "animals",
            200
        )
        
        if success and isinstance(response, list):
            self.log(f"Found {len(response)} animals in database")
            # Verify our animal is in the list
            found = any(animal["id"] == self.created_animal_id for animal in response)
            if not found:
                self.log("❌ Created animal not found in list", "ERROR")
                return False

        # Get specific animal
        success, response = self.run_test(
            "Get Specific Animal",
            "GET",
            f"animals/{self.created_animal_id}",
            200
        )
        
        if success:
            if response.get("name") == animal_data["name"]:
                self.log("✅ Animal data matches creation")
            else:
                self.log("❌ Animal data mismatch", "ERROR")
                return False

        return True

    def test_ned_calculation(self):
        """Test NED calculation endpoint"""
        if not self.created_animal_id:
            self.log("❌ No animal available for NED calculation", "ERROR")
            return False

        # Test NED calculation with different activity factors
        activity_factors = ["adulto", "manutencao", "jovem_doente"]
        weight = 26.0  # Updated weight from previous test
        
        for factor in activity_factors:
            success, response = self.run_test(
                f"NED Calculation - {factor}",
                "POST",
                f"calculate/ned?weight_kg={weight}&activity_factor={factor}",
                200
            )
            
            if success:
                ned = response.get("ned_kcal")
                fa_value = response.get("activity_factor_value")
                expected_ned = 49 * (weight ** 0.75) * fa_value
                
                if abs(ned - expected_ned) < 0.1:  # Allow small floating point differences
                    self.log(f"✅ NED calculation correct: {ned} kcal (FA={fa_value})")
                else:
                    self.log(f"❌ NED calculation incorrect: got {ned}, expected {expected_ned:.1f}", "ERROR")
                    return False
            else:
                return False
        
        return True

    def test_full_diet_calculation(self):
        """Test complete diet calculation and save to history with specific diet_breakdown"""
        if not self.created_animal_id:
            self.log("❌ No animal available for diet calculation", "ERROR")
            return False

        # Test full diet calculation with specific requirements from review request
        diet_data = {
            "animal_id": self.created_animal_id,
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
        
        success, response = self.run_test(
            "Full Diet Calculation with Diet Breakdown",
            "POST",
            "calculate/full-diet",
            200,
            data=diet_data
        )
        
        if success:
            self.created_calculation_id = response.get("id")
            ned = response.get("ned_kcal")
            total_volume = response.get("total_volume_ml")
            volume_alert = response.get("volume_alert")
            diet_breakdown = response.get("diet_breakdown")
            
            self.log(f"Diet calculated: {ned} kcal, {total_volume} ml, Alert: {volume_alert}")
            
            # Verify calculation components
            if "diet_details" in response:
                details = response["diet_details"]
                self.log(f"Diet components: {list(details.keys())}")
            
            # Verify diet_breakdown was saved correctly
            if diet_breakdown:
                self.log("✅ Diet breakdown saved in calculation")
                if "receitas" in diet_breakdown and "racoes" in diet_breakdown:
                    receitas = diet_breakdown["receitas"]
                    racoes = diet_breakdown["racoes"]
                    self.log(f"Receitas: {len(receitas)} items, Rações: {len(racoes)} items")
                    
                    # Verify specific items from the test data
                    papa_found = any(r.get("nome") == "Papa de Tamanduá" for r in receitas)
                    leite_found = any(r.get("nome") == "Leite de Cabra" for r in receitas)
                    racao_found = any(r.get("nome") == "Ração de Tamanduá" for r in racoes)
                    
                    if papa_found and leite_found and racao_found:
                        self.log("✅ All expected diet breakdown items found")
                    else:
                        self.log("❌ Missing expected diet breakdown items", "ERROR")
                        return False
                else:
                    self.log("❌ Diet breakdown missing receitas or racoes", "ERROR")
                    return False
            else:
                self.log("❌ Diet breakdown not saved in calculation", "ERROR")
                return False
            
            return True
        
        return False

    def test_history_operations(self):
        """Test history retrieval and management with diet_breakdown verification"""
        # Get all history
        success, response = self.run_test(
            "Get All History",
            "GET",
            "history",
            200
        )
        
        if success and isinstance(response, list):
            self.log(f"Found {len(response)} calculations in history")
            
            # Verify our calculation is in history
            if self.created_calculation_id:
                found_calc = None
                for calc in response:
                    if calc["id"] == self.created_calculation_id:
                        found_calc = calc
                        break
                
                if found_calc:
                    self.log("✅ Created calculation found in history")
                    
                    # Verify diet_breakdown is present and correct in history
                    diet_breakdown = found_calc.get("diet_breakdown")
                    if diet_breakdown:
                        self.log("✅ Diet breakdown found in history")
                        
                        # Check structure
                        if "receitas" in diet_breakdown and "racoes" in diet_breakdown:
                            receitas = diet_breakdown["receitas"]
                            racoes = diet_breakdown["racoes"]
                            self.log(f"History breakdown - Receitas: {len(receitas)}, Rações: {len(racoes)}")
                            
                            # Verify specific items are preserved
                            papa_found = any(r.get("nome") == "Papa de Tamanduá" for r in receitas)
                            leite_found = any(r.get("nome") == "Leite de Cabra" for r in receitas)
                            racao_found = any(r.get("nome") == "Ração de Tamanduá" for r in racoes)
                            
                            if papa_found and leite_found and racao_found:
                                self.log("✅ All diet breakdown items preserved in history")
                            else:
                                self.log("❌ Diet breakdown items missing in history", "ERROR")
                                return False
                        else:
                            self.log("❌ Diet breakdown structure incomplete in history", "ERROR")
                            return False
                    else:
                        self.log("❌ Diet breakdown not found in history", "ERROR")
                        return False
                else:
                    self.log("❌ Created calculation not found in history", "ERROR")
                    return False

        # Get history filtered by animal
        if self.created_animal_id:
            success, response = self.run_test(
                "Get Animal History",
                "GET",
                "history",
                200,
                params={"animal_id": self.created_animal_id}
            )
            
            if success and isinstance(response, list):
                self.log(f"Found {len(response)} calculations for this animal")
                
                # Verify diet_breakdown is also present in filtered results
                if response and self.created_calculation_id:
                    animal_calc = next((calc for calc in response if calc["id"] == self.created_calculation_id), None)
                    if animal_calc and animal_calc.get("diet_breakdown"):
                        self.log("✅ Diet breakdown preserved in animal-filtered history")
                    else:
                        self.log("❌ Diet breakdown missing in animal-filtered history", "ERROR")
                        return False

        return True

    def test_milk_dilution_calculation(self):
        """Test milk dilution calculation"""
        success, response = self.run_test(
            "Milk Dilution Calculation",
            "POST",
            "calculate/milk-dilution?milk_type=leite_cabra&milk_grams=100&water_ml=150",
            200
        )
        
        if success:
            total_kcal = response.get("total_kcal")
            total_volume = response.get("total_volume_ml")
            density = response.get("density_kcal_ml")
            
            # Verify calculation: 100g * 5.30 kcal/g = 530 kcal
            expected_kcal = 100 * 5.30
            if abs(total_kcal - expected_kcal) < 0.1:
                self.log(f"✅ Milk dilution correct: {total_kcal} kcal, {total_volume} ml, {density} kcal/ml")
                return True
            else:
                self.log(f"❌ Milk dilution incorrect: got {total_kcal}, expected {expected_kcal}", "ERROR")
                return False
        
        return False

    def test_recipe_scaling(self):
        """Test recipe scaling calculation"""
        success, response = self.run_test(
            "Recipe Scaling - Sucedâneo",
            "POST",
            "calculate/scale-recipe?recipe_id=sucedaneo&target_kcal=500",
            200
        )
        
        if success:
            scale_factor = response.get("scale_factor")
            target_kcal = response.get("target_kcal")
            total_volume = response.get("total_volume_ml")
            
            # Original sucedâneo has 1079 kcal, so scale factor should be ~0.463
            expected_scale = 500 / 1079
            if abs(scale_factor - expected_scale) < 0.01:
                self.log(f"✅ Recipe scaling correct: {scale_factor}× factor, {total_volume} ml")
                return True
            else:
                self.log(f"❌ Recipe scaling incorrect: got {scale_factor}, expected {expected_scale:.3f}", "ERROR")
                return False
        
        return False

    def cleanup_test_data(self):
        """Clean up test data"""
        cleanup_success = True
        
        # Delete test calculation
        if self.created_calculation_id:
            success, _ = self.run_test(
                "Delete Test Calculation",
                "DELETE",
                f"history/{self.created_calculation_id}",
                200
            )
            cleanup_success = cleanup_success and success

        # Delete test animal
        if self.created_animal_id:
            success, _ = self.run_test(
                "Delete Test Animal",
                "DELETE",
                f"animals/{self.created_animal_id}",
                200
            )
            cleanup_success = cleanup_success and success

        return cleanup_success

    def run_all_tests(self):
        """Run complete test suite"""
        self.log("🚀 Starting Tamanduá Nutri Backend API Tests")
        self.log(f"Testing against: {self.base_url}")
        
        test_results = []
        
        # Test sequence
        tests = [
            ("API Root", self.test_root_endpoint),
            ("Constants Endpoints", self.test_constants_endpoints),
            ("Animal CRUD", self.test_animal_crud),
            ("NED Calculation", self.test_ned_calculation),
            ("Full Diet Calculation", self.test_full_diet_calculation),
            ("History Operations", self.test_history_operations),
            ("Milk Dilution", self.test_milk_dilution_calculation),
            ("Recipe Scaling", self.test_recipe_scaling),
        ]
        
        for test_name, test_func in tests:
            self.log(f"\n📋 Running {test_name} tests...")
            try:
                result = test_func()
                test_results.append((test_name, result))
                if result:
                    self.log(f"✅ {test_name} tests passed")
                else:
                    self.log(f"❌ {test_name} tests failed", "ERROR")
            except Exception as e:
                self.log(f"❌ {test_name} tests crashed: {str(e)}", "ERROR")
                test_results.append((test_name, False))
        
        # Cleanup
        self.log(f"\n🧹 Cleaning up test data...")
        cleanup_result = self.cleanup_test_data()
        if cleanup_result:
            self.log("✅ Cleanup completed")
        else:
            self.log("⚠️ Cleanup had issues", "WARNING")
        
        # Final results
        self.log(f"\n📊 Test Results Summary:")
        self.log(f"Total API calls: {self.tests_run}")
        self.log(f"Successful calls: {self.tests_passed}")
        self.log(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        failed_tests = [name for name, result in test_results if not result]
        if failed_tests:
            self.log(f"❌ Failed test categories: {', '.join(failed_tests)}", "ERROR")
            return 1
        else:
            self.log("🎉 All test categories passed!")
            return 0

def main():
    """Main test execution"""
    tester = TamanduaNutriTester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())