#!/usr/bin/env python3
"""
Comprehensive backend API testing for Money Management App
Tests all CRUD operations for Budget, Subscriptions, Wallets, Expenses, and Transactions
"""

import requests
import json
import sys
from datetime import datetime

# Backend URL from frontend .env
BASE_URL = "https://moneyflow-app-36.preview.emergentagent.com/api"

class APITester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self.test_results = []
        self.created_ids = {
            'subscriptions': [],
            'wallets': [],
            'expenses': [],
            'transactions': []
        }

    def log_test(self, test_name, success, details=""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if details:
            print(f"   Details: {details}")
        self.test_results.append({
            'test': test_name,
            'success': success,
            'details': details
        })

    def make_request(self, method, endpoint, data=None, params=None):
        """Make HTTP request with error handling"""
        url = f"{BASE_URL}{endpoint}"
        try:
            if method == 'GET':
                response = self.session.get(url, params=params)
            elif method == 'POST':
                response = self.session.post(url, json=data, params=params)
            elif method == 'PUT':
                response = self.session.put(url, json=data, params=params)
            elif method == 'DELETE':
                response = self.session.delete(url)
            
            return response
        except Exception as e:
            print(f"Request failed: {e}")
            return None

    def test_root_endpoint(self):
        """Test root API endpoint"""
        print("\n=== Testing Root Endpoint ===")
        response = self.make_request('GET', '/')
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('message') == 'Money Management API':
                self.log_test("Root endpoint", True, "API is accessible")
            else:
                self.log_test("Root endpoint", False, f"Unexpected response: {data}")
        else:
            self.log_test("Root endpoint", False, f"Status: {response.status_code if response else 'No response'}")

    def test_budget_config_api(self):
        """Test Budget Config API endpoints"""
        print("\n=== Testing Budget Config API ===")
        
        # Test GET budget (should create default if not exists)
        response = self.make_request('GET', '/budget')
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("GET /budget", True, f"Retrieved budget config: {data.get('monthly_salary', 0)}")
        else:
            self.log_test("GET /budget", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test PUT budget with salary and balance
        response = self.make_request('PUT', '/budget', params={'salary': 2500, 'balance': 1000})
        if response and response.status_code == 200:
            data = response.json()
            if data.get('monthly_salary') == 2500 and data.get('remaining_balance') == 1000:
                self.log_test("PUT /budget", True, "Budget updated successfully")
            else:
                self.log_test("PUT /budget", False, f"Values not updated correctly: {data}")
        else:
            self.log_test("PUT /budget", False, f"Status: {response.status_code if response else 'No response'}")

        # Test POST budget/transfer
        transfer_data = {"amount": 500}
        response = self.make_request('POST', '/budget/transfer', data=transfer_data)
        if response and response.status_code == 200:
            data = response.json()
            if data.get('remaining_balance') == 1500:  # 1000 + 500
                self.log_test("POST /budget/transfer", True, "Transfer successful")
            else:
                self.log_test("POST /budget/transfer", False, f"Balance not updated correctly: {data}")
        else:
            self.log_test("POST /budget/transfer", False, f"Status: {response.status_code if response else 'No response'}")

    def test_subscriptions_crud(self):
        """Test Subscriptions CRUD operations"""
        print("\n=== Testing Subscriptions CRUD ===")
        
        # Test GET subscriptions (initially empty)
        response = self.make_request('GET', '/subscriptions')
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("GET /subscriptions", True, f"Retrieved {len(data)} subscriptions")
        else:
            self.log_test("GET /subscriptions", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test POST subscription
        subscription_data = {
            "name": "Netflix",
            "amount": 15.99,
            "day_of_month": 15,
            "icon": "tv",
            "color": "#E50914"
        }
        response = self.make_request('POST', '/subscriptions', data=subscription_data)
        if response and response.status_code == 200:
            data = response.json()
            subscription_id = data.get('id')
            if subscription_id:
                self.created_ids['subscriptions'].append(subscription_id)
                self.log_test("POST /subscriptions", True, f"Created subscription: {subscription_id}")
            else:
                self.log_test("POST /subscriptions", False, "No ID returned")
                return
        else:
            self.log_test("POST /subscriptions", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test PUT subscription
        update_data = {
            "name": "Netflix Premium",
            "amount": 19.99,
            "day_of_month": 15,
            "icon": "tv",
            "color": "#E50914"
        }
        response = self.make_request('PUT', f'/subscriptions/{subscription_id}', data=update_data)
        if response and response.status_code == 200:
            data = response.json()
            if data.get('name') == "Netflix Premium" and data.get('amount') == 19.99:
                self.log_test("PUT /subscriptions/{id}", True, "Subscription updated successfully")
            else:
                self.log_test("PUT /subscriptions/{id}", False, f"Update failed: {data}")
        else:
            self.log_test("PUT /subscriptions/{id}", False, f"Status: {response.status_code if response else 'No response'}")

        # Test DELETE subscription
        response = self.make_request('DELETE', f'/subscriptions/{subscription_id}')
        if response and response.status_code == 200:
            self.log_test("DELETE /subscriptions/{id}", True, "Subscription deleted successfully")
            self.created_ids['subscriptions'].remove(subscription_id)
        else:
            self.log_test("DELETE /subscriptions/{id}", False, f"Status: {response.status_code if response else 'No response'}")

    def test_wallets_crud(self):
        """Test Wallets CRUD operations"""
        print("\n=== Testing Wallets CRUD ===")
        
        # Test GET wallets
        response = self.make_request('GET', '/wallets')
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("GET /wallets", True, f"Retrieved {len(data)} wallets")
        else:
            self.log_test("GET /wallets", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test POST wallet
        wallet_data = {
            "name": "Food",
            "budget": 500,
            "spent": 0,
            "icon": "coffee",
            "color": "#10B981"
        }
        response = self.make_request('POST', '/wallets', data=wallet_data)
        if response and response.status_code == 200:
            data = response.json()
            wallet_id = data.get('id')
            if wallet_id:
                self.created_ids['wallets'].append(wallet_id)
                self.log_test("POST /wallets", True, f"Created wallet: {wallet_id}")
            else:
                self.log_test("POST /wallets", False, "No ID returned")
                return
        else:
            self.log_test("POST /wallets", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test PUT wallet
        update_data = {
            "name": "Food & Dining",
            "budget": 600,
            "spent": 0,
            "icon": "coffee",
            "color": "#10B981"
        }
        response = self.make_request('PUT', f'/wallets/{wallet_id}', data=update_data)
        if response and response.status_code == 200:
            data = response.json()
            if data.get('name') == "Food & Dining" and data.get('budget') == 600:
                self.log_test("PUT /wallets/{id}", True, "Wallet updated successfully")
            else:
                self.log_test("PUT /wallets/{id}", False, f"Update failed: {data}")
        else:
            self.log_test("PUT /wallets/{id}", False, f"Status: {response.status_code if response else 'No response'}")

        # Test POST wallets/spend
        spend_data = {
            "wallet_id": wallet_id,
            "amount": 50,
            "description": "Lunch at restaurant",
            "date": "2026-03-23"
        }
        response = self.make_request('POST', '/wallets/spend', data=spend_data)
        if response and response.status_code == 200:
            data = response.json()
            if data.get('message') == "Expense recorded":
                self.log_test("POST /wallets/spend", True, "Expense recorded successfully")
                # Store transaction ID for cleanup
                transaction = data.get('transaction', {})
                if transaction.get('id'):
                    self.created_ids['transactions'].append(transaction['id'])
            else:
                self.log_test("POST /wallets/spend", False, f"Unexpected response: {data}")
        else:
            self.log_test("POST /wallets/spend", False, f"Status: {response.status_code if response else 'No response'}")

        # Test DELETE wallet
        response = self.make_request('DELETE', f'/wallets/{wallet_id}')
        if response and response.status_code == 200:
            self.log_test("DELETE /wallets/{id}", True, "Wallet deleted successfully")
            self.created_ids['wallets'].remove(wallet_id)
        else:
            self.log_test("DELETE /wallets/{id}", False, f"Status: {response.status_code if response else 'No response'}")

    def test_expenses_crud(self):
        """Test Expenses CRUD operations"""
        print("\n=== Testing Expenses CRUD ===")
        
        # Test GET expenses
        response = self.make_request('GET', '/expenses')
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("GET /expenses", True, f"Retrieved {len(data)} expenses")
        else:
            self.log_test("GET /expenses", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test POST expense
        expense_data = {
            "name": "Rent",
            "amount": 800,
            "is_fixed": True
        }
        response = self.make_request('POST', '/expenses', data=expense_data)
        if response and response.status_code == 200:
            data = response.json()
            expense_id = data.get('id')
            if expense_id:
                self.created_ids['expenses'].append(expense_id)
                self.log_test("POST /expenses", True, f"Created expense: {expense_id}")
            else:
                self.log_test("POST /expenses", False, "No ID returned")
                return
        else:
            self.log_test("POST /expenses", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test PUT expense
        update_data = {
            "name": "Monthly Rent",
            "amount": 850,
            "is_fixed": True
        }
        response = self.make_request('PUT', f'/expenses/{expense_id}', data=update_data)
        if response and response.status_code == 200:
            data = response.json()
            if data.get('name') == "Monthly Rent" and data.get('amount') == 850:
                self.log_test("PUT /expenses/{id}", True, "Expense updated successfully")
            else:
                self.log_test("PUT /expenses/{id}", False, f"Update failed: {data}")
        else:
            self.log_test("PUT /expenses/{id}", False, f"Status: {response.status_code if response else 'No response'}")

        # Test DELETE expense
        response = self.make_request('DELETE', f'/expenses/{expense_id}')
        if response and response.status_code == 200:
            self.log_test("DELETE /expenses/{id}", True, "Expense deleted successfully")
            self.created_ids['expenses'].remove(expense_id)
        else:
            self.log_test("DELETE /expenses/{id}", False, f"Status: {response.status_code if response else 'No response'}")

    def test_transactions_api(self):
        """Test Transactions API operations"""
        print("\n=== Testing Transactions API ===")
        
        # Test GET transactions
        response = self.make_request('GET', '/transactions')
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("GET /transactions", True, f"Retrieved {len(data)} transactions")
        else:
            self.log_test("GET /transactions", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test GET transactions with month filter
        response = self.make_request('GET', '/transactions', params={'month': '2026-03'})
        if response and response.status_code == 200:
            data = response.json()
            self.log_test("GET /transactions?month=2026-03", True, f"Retrieved {len(data)} transactions for March 2026")
        else:
            self.log_test("GET /transactions?month=2026-03", False, f"Status: {response.status_code if response else 'No response'}")

        # Test POST transaction
        transaction_data = {
            "description": "Grocery shopping",
            "amount": 75.50,
            "date": "2026-03-23",
            "category": "food"
        }
        response = self.make_request('POST', '/transactions', data=transaction_data)
        if response and response.status_code == 200:
            data = response.json()
            transaction_id = data.get('id')
            if transaction_id:
                self.created_ids['transactions'].append(transaction_id)
                self.log_test("POST /transactions", True, f"Created transaction: {transaction_id}")
            else:
                self.log_test("POST /transactions", False, "No ID returned")
                return
        else:
            self.log_test("POST /transactions", False, f"Status: {response.status_code if response else 'No response'}")
            return

        # Test DELETE transaction
        response = self.make_request('DELETE', f'/transactions/{transaction_id}')
        if response and response.status_code == 200:
            self.log_test("DELETE /transactions/{id}", True, "Transaction deleted successfully")
            self.created_ids['transactions'].remove(transaction_id)
        else:
            self.log_test("DELETE /transactions/{id}", False, f"Status: {response.status_code if response else 'No response'}")

    def test_reset_api(self):
        """Test Reset API"""
        print("\n=== Testing Reset API ===")
        
        response = self.make_request('POST', '/reset')
        if response and response.status_code == 200:
            data = response.json()
            if data.get('message') == "Data reset complete":
                self.log_test("POST /reset", True, "Data reset successful")
                # Clear our tracking since everything was reset
                for key in self.created_ids:
                    self.created_ids[key] = []
            else:
                self.log_test("POST /reset", False, f"Unexpected response: {data}")
        else:
            self.log_test("POST /reset", False, f"Status: {response.status_code if response else 'No response'}")

    def cleanup_test_data(self):
        """Clean up any remaining test data"""
        print("\n=== Cleaning up test data ===")
        
        # Delete remaining subscriptions
        for sub_id in self.created_ids['subscriptions']:
            self.make_request('DELETE', f'/subscriptions/{sub_id}')
        
        # Delete remaining wallets
        for wallet_id in self.created_ids['wallets']:
            self.make_request('DELETE', f'/wallets/{wallet_id}')
        
        # Delete remaining expenses
        for expense_id in self.created_ids['expenses']:
            self.make_request('DELETE', f'/expenses/{expense_id}')
        
        # Delete remaining transactions
        for transaction_id in self.created_ids['transactions']:
            self.make_request('DELETE', f'/transactions/{transaction_id}')

    def run_all_tests(self):
        """Run all API tests"""
        print(f"Starting comprehensive API testing for: {BASE_URL}")
        print("=" * 60)
        
        # Test in order of priority
        self.test_root_endpoint()
        self.test_budget_config_api()
        self.test_subscriptions_crud()
        self.test_wallets_crud()
        self.test_expenses_crud()
        self.test_transactions_api()
        self.test_reset_api()
        
        # Cleanup
        self.cleanup_test_data()
        
        # Summary
        self.print_summary()

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result['success'])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        # List failed tests
        failed_tests = [result for result in self.test_results if not result['success']]
        if failed_tests:
            print("\nFAILED TESTS:")
            for test in failed_tests:
                print(f"❌ {test['test']}: {test['details']}")
        
        print("\n" + "=" * 60)
        return passed == total

if __name__ == "__main__":
    tester = APITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)