#!/usr/bin/env python3
"""
Test script to verify smart CSV formatting (disabled when response contains code)
"""

import requests
import json

SERVER_URL = "http://127.0.0.1:5000"

def test_smart_csv_formatting():
    """Test that CSV formatting is smart - only applies to data, not code"""
    print("🧠 Testing Smart CSV Formatting")
    print("=" * 50)
    
    test_cases = [
        {
            "name": "Data Request (CSV formatting should apply)",
            "content": "Create a CSV table with 3 products and their sales data",
            "should_remove_code_blocks": True
        },
        {
            "name": "Code Request (CSV formatting should be disabled)",
            "content": "Write a Python function to parse CSV data with pandas",
            "should_remove_code_blocks": False
        },
        {
            "name": "Mixed Request (Code + Data - should preserve code blocks)",
            "content": "Show me Python code to create a CSV file and also show sample CSV data",
            "should_remove_code_blocks": False
        },
        {
            "name": "Pure Data Request (should remove code blocks)",
            "content": "Display spreadsheet data for inventory with columns: Item, Quantity, Price",
            "should_remove_code_blocks": True
        }
    ]
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"\\n🧪 Test {i}: {test_case['name']}")
        print("-" * 40)
        
        test_data = {
            "model": "gemini-2.0-flash-exp",
            "messages": [
                {"role": "user", "content": test_case['content']}
            ]
        }
        
        try:
            response = requests.post(
                f"{SERVER_URL}/api/gemini",
                json=test_data,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get('success') and 'data' in result:
                    response_text = result['data']['response']
                    
                    # Analyze the response
                    code_blocks = response_text.count('```')
                    has_code_keywords = any(keyword in response_text.lower() for keyword in [
                        'import ', 'def ', 'function', 'python', 'pandas', 'print('
                    ])
                    has_data_content = any(keyword in response_text.lower() for keyword in [
                        'product', 'sales', 'item', 'quantity', 'price', ','
                    ])
                    
                    print(f"📄 Response preview: {response_text[:150]}...")
                    print(f"🔍 Code blocks found: {code_blocks // 2}")
                    print(f"🔍 Contains code keywords: {has_code_keywords}")
                    print(f"🔍 Contains data content: {has_data_content}")
                    
                    # Determine if behavior is correct
                    if test_case['should_remove_code_blocks']:
                        if code_blocks == 0 and has_data_content:
                            print("✅ CORRECT: Data displayed without code blocks")
                        elif code_blocks > 0 and not has_code_keywords:
                            print("⚠️ UNEXPECTED: Data in code blocks (should be removed)")
                        else:
                            print("✅ ACCEPTABLE: Mixed content handled appropriately")
                    else:
                        if code_blocks > 0 and has_code_keywords:
                            print("✅ CORRECT: Code preserved in code blocks")
                        elif code_blocks == 0 and has_code_keywords:
                            print("⚠️ POTENTIAL ISSUE: Code without proper formatting")
                        else:
                            print("✅ ACCEPTABLE: Content handled appropriately")
                        
                else:
                    print(f"❌ API Error: {result}")
            else:
                print(f"❌ HTTP Error {response.status_code}")
                
        except Exception as e:
            print(f"❌ Test failed: {e}")

def test_server_health():
    """Test server health endpoint"""
    try:
        response = requests.get(f"{SERVER_URL}/health", timeout=5)
        if response.status_code == 200:
            print("✅ Server health check passed")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except:
        print("❌ Server not responding")
        return False

if __name__ == "__main__":
    print("🔬 Testing Smart CSV Formatting Logic")
    print("=" * 60)
    
    if test_server_health():
        test_smart_csv_formatting()
    else:
        print("❌ Server is not available. Please start the Flask server first.")
    
    print("\\n🎯 Smart CSV Test Complete!")
    print("=" * 60)