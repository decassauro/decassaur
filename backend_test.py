import requests
import sys
from datetime import datetime

class VeterinaryNutritionAPITester:
    def __init__(self, base_url="https://zoonutrix.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response keys: {list(response_data.keys()) if isinstance(response_data, dict) else 'Non-dict response'}")
                except:
                    print(f"   Response: {response.text[:100]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")

            return success, response.json() if response.status_code < 400 else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )

    def test_get_foods_all(self):
        """Test getting all foods"""
        return self.run_test(
            "Get All Foods",
            "GET",
            "foods",
            200
        )

    def test_get_foods_canid(self):
        """Test getting foods for canids"""
        return self.run_test(
            "Get Canid Foods",
            "GET",
            "foods",
            200,
            params={"species": "canid"}
        )

    def test_get_foods_felid(self):
        """Test getting foods for felids"""
        return self.run_test(
            "Get Felid Foods",
            "GET",
            "foods",
            200,
            params={"species": "felid"}
        )

    def test_calculate_nutrition_canid_valid(self):
        """Test nutrition calculation for canid with valid data"""
        return self.run_test(
            "Calculate Nutrition - Canid Valid",
            "POST",
            "calculate",
            200,
            data={
                "species": "canid",
                "weight_kg": 25.0,
                "life_stage": "adult",
                "activity_level": "moderate",
                "foods": [
                    {"food_id": "chicken_breast_raw", "amount_grams": 200},
                    {"food_id": "fruit_salad", "amount_grams": 100}
                ]
            }
        )

    def test_calculate_nutrition_felid_valid(self):
        """Test nutrition calculation for felid with valid data"""
        return self.run_test(
            "Calculate Nutrition - Felid Valid",
            "POST",
            "calculate",
            200,
            data={
                "species": "felid",
                "weight_kg": 15.0,
                "life_stage": "adult",
                "activity_level": "moderate",
                "foods": [
                    {"food_id": "chicken_breast_raw", "amount_grams": 150},
                    {"food_id": "beef_ground", "amount_grams": 100}
                ]
            }
        )

    def test_calculate_nutrition_felid_with_fruit_invalid(self):
        """Test nutrition calculation for felid with fruit (should fail)"""
        return self.run_test(
            "Calculate Nutrition - Felid with Fruit (Invalid)",
            "POST",
            "calculate",
            400,  # Should fail with 400
            data={
                "species": "felid",
                "weight_kg": 15.0,
                "life_stage": "adult",
                "activity_level": "moderate",
                "foods": [
                    {"food_id": "chicken_breast_raw", "amount_grams": 150},
                    {"food_id": "fruit_salad", "amount_grams": 100}  # This should cause error
                ]
            }
        )

    def test_calculate_nutrition_puppy(self):
        """Test nutrition calculation for puppy"""
        return self.run_test(
            "Calculate Nutrition - Puppy",
            "POST",
            "calculate",
            200,
            data={
                "species": "canid",
                "weight_kg": 5.0,
                "life_stage": "puppy",
                "activity_level": "moderate",
                "foods": [
                    {"food_id": "chicken_breast_cooked", "amount_grams": 100},
                    {"food_id": "pet_milk", "amount_grams": 50}
                ]
            }
        )

    def test_calculate_nutrition_no_foods(self):
        """Test nutrition calculation with no foods (should fail)"""
        return self.run_test(
            "Calculate Nutrition - No Foods (Invalid)",
            "POST",
            "calculate",
            422,  # Validation error
            data={
                "species": "canid",
                "weight_kg": 25.0,
                "life_stage": "adult",
                "activity_level": "moderate",
                "foods": []
            }
        )

    def test_calculate_nutrition_invalid_weight(self):
        """Test nutrition calculation with invalid weight"""
        return self.run_test(
            "Calculate Nutrition - Invalid Weight",
            "POST",
            "calculate",
            422,  # Validation error
            data={
                "species": "canid",
                "weight_kg": -5.0,  # Invalid negative weight
                "life_stage": "adult",
                "activity_level": "moderate",
                "foods": [
                    {"food_id": "chicken_breast_raw", "amount_grams": 200}
                ]
            }
        )

    def test_adjust_portions_valid(self):
        """Test portion adjustment with valid data"""
        return self.run_test(
            "Adjust Portions - Valid",
            "POST",
            "adjust-portions",
            200,
            data={
                "species": "canid",
                "foods": [
                    {"food_id": "chicken_breast_raw", "amount_grams": 200},
                    {"food_id": "fruit_salad", "amount_grams": 100}
                ],
                "target_kcal": 500.0
            }
        )

    def test_adjust_portions_zero_calories(self):
        """Test portion adjustment with zero calorie foods"""
        return self.run_test(
            "Adjust Portions - Zero Calories",
            "POST",
            "adjust-portions",
            400,  # Should fail
            data={
                "species": "canid",
                "foods": [
                    {"food_id": "chicken_breast_raw", "amount_grams": 0}
                ],
                "target_kcal": 500.0
            }
        )

def main():
    # Setup
    tester = VeterinaryNutritionAPITester()
    
    print("🧪 Starting Veterinary Nutrition API Tests")
    print(f"📍 Testing against: {tester.base_url}")
    print("=" * 60)

    # Run all tests
    test_methods = [
        tester.test_root_endpoint,
        tester.test_get_foods_all,
        tester.test_get_foods_canid,
        tester.test_get_foods_felid,
        tester.test_calculate_nutrition_canid_valid,
        tester.test_calculate_nutrition_felid_valid,
        tester.test_calculate_nutrition_felid_with_fruit_invalid,
        tester.test_calculate_nutrition_puppy,
        tester.test_calculate_nutrition_no_foods,
        tester.test_calculate_nutrition_invalid_weight,
        tester.test_adjust_portions_valid,
        tester.test_adjust_portions_zero_calories
    ]

    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test {test_method.__name__} crashed: {str(e)}")

    # Print results
    print("\n" + "=" * 60)
    print(f"📊 Tests completed: {tester.tests_passed}/{tester.tests_run}")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())