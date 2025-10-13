#!/usr/bin/env python3
"""
Complete Integration Test - HuggingFace + Firestore
"""

import requests
import json
import time

def test_backend():
    """Test the working backend server"""
    
    print("🧪 Testing Working Backend Server...")
    
    base_url = "http://127.0.0.1:5001"
    
    # Test 1: Health check
    try:
        response = requests.get(f"{base_url}/health")
        print(f"✅ Health check: {response.status_code} - {response.json()}")
    except Exception as e:
        print(f"❌ Health check failed: {e}")
        return False
    
    # Test 2: Test endpoint
    try:
        response = requests.post(f"{base_url}/api/test", json={})
        print(f"✅ Test endpoint: {response.status_code} - {response.json()}")
    except Exception as e:
        print(f"❌ Test endpoint failed: {e}")
        return False
    
    # Test 3: Image generation
    try:
        print("🎨 Testing image generation...")
        response = requests.post(
            f"{base_url}/api/generate-image-hf",
            json={"prompt": "Here's an image of an astronaut riding a horse"},
            timeout=30
        )
        
        print(f"📊 Image generation: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Image generated successfully!")
            print(f"   Success: {data.get('success')}")
            print(f"   Model: {data.get('model')}")
            print(f"   Prompt: {data.get('prompt')}")
            print(f"   Provider: {data.get('provider')}")
            print(f"   Message: {data.get('message')}")
            print(f"   Image size: {len(data.get('image_base64', ''))} characters")
            
            # Save test image
            if data.get('image_base64'):
                import base64
                
                # Decode and save
                image_data = base64.b64decode(data['image_base64'])
                with open('test_generated_image.png', 'wb') as f:
                    f.write(image_data)
                print(f"💾 Saved test image: test_generated_image.png")
                
            return data
        else:
            print(f"❌ Image generation failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Image generation error: {e}")
        return False

def create_test_html():
    """Create a test HTML file to verify Firestore integration"""
    
    html_content = '''<!DOCTYPE html>
<html>
<head>
    <title>Firestore Image Test</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-100 p-8">
    <div class="max-w-4xl mx-auto">
        <h1 class="text-2xl font-bold mb-6">🔥 Firestore Image Storage Test</h1>
        
        <div class="bg-white p-6 rounded-lg shadow-md mb-6">
            <h2 class="text-lg font-semibold mb-4">Generate & Save Image</h2>
            <div class="flex gap-4">
                <input type="text" id="promptInput" placeholder="Enter image prompt..." 
                       class="flex-1 px-3 py-2 border rounded-lg" 
                       value="Here's an image of an astronaut riding a horse">
                <button onclick="generateAndSave()" 
                        class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Generate & Save
                </button>
            </div>
        </div>
        
        <div class="bg-white p-6 rounded-lg shadow-md mb-6">
            <h2 class="text-lg font-semibold mb-4">Results</h2>
            <div id="results" class="text-gray-500">Click "Generate & Save" to test the system...</div>
        </div>
        
        <div class="bg-white p-6 rounded-lg shadow-md">
            <h2 class="text-lg font-semibold mb-4">Image Gallery</h2>
            <div id="gallery" class="text-gray-500">Gallery will load here...</div>
            <button onclick="loadGallery()" 
                    class="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                Load Gallery
            </button>
        </div>
    </div>

    <!-- Firebase Configuration -->
    <script type="module" src="firebase-config.js"></script>
    
    <script type="module">
        // Wait for Firebase to initialize
        setTimeout(() => {
            console.log('🔥 Firebase loaded:', !!window.firebaseImageStorage);
            
            if (!window.firebaseImageStorage) {
                document.getElementById('results').innerHTML = 
                    '<p class="text-red-500">❌ Firebase not initialized. Check console for errors.</p>';
            }
        }, 1000);
        
        // Make functions global
        window.generateAndSave = async function() {
            const prompt = document.getElementById('promptInput').value;
            const results = document.getElementById('results');
            
            results.innerHTML = '<p class="text-blue-500">🎨 Generating image...</p>';
            
            try {
                // Step 1: Generate image
                const response = await fetch('http://127.0.0.1:5001/api/generate-image-hf', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({prompt: prompt})
                });
                
                const imageData = await response.json();
                
                if (!imageData.success) {
                    throw new Error(imageData.error);
                }
                
                results.innerHTML = '<p class="text-green-500">✅ Image generated! Saving to Firestore...</p>';
                
                // Step 2: Save to Firestore
                if (window.firebaseImageStorage) {
                    const saveResult = await window.firebaseImageStorage.uploadAndFormat(
                        imageData.image_base64,
                        prompt,
                        imageData.model
                    );
                    
                    if (saveResult.success) {
                        results.innerHTML = `
                            <div class="space-y-4">
                                <p class="text-green-500">🎉 Success! Image saved to Firestore!</p>
                                <img src="${saveResult.imageUrl}" alt="${prompt}" class="max-w-md rounded-lg">
                                <div class="text-sm text-gray-600">
                                    <p><strong>Document ID:</strong> ${saveResult.documentId}</p>
                                    <p><strong>Size:</strong> ${(saveResult.metadata.size / 1024).toFixed(1)} KB</p>
                                    <p><strong>Model:</strong> ${saveResult.metadata.model}</p>
                                </div>
                            </div>
                        `;
                    } else {
                        results.innerHTML = `
                            <div>
                                <p class="text-orange-500">⚠️ Firestore save failed, but image generated:</p>
                                <img src="data:image/png;base64,${imageData.image_base64}" alt="${prompt}" class="max-w-md rounded-lg mt-2">
                                <p class="text-sm text-red-500 mt-2">Error: ${saveResult.error}</p>
                            </div>
                        `;
                    }
                } else {
                    results.innerHTML = `
                        <div>
                            <p class="text-orange-500">⚠️ Firebase not available, showing local image:</p>
                            <img src="data:image/png;base64,${imageData.image_base64}" alt="${prompt}" class="max-w-md rounded-lg mt-2">
                        </div>
                    `;
                }
                
            } catch (error) {
                results.innerHTML = `<p class="text-red-500">❌ Error: ${error.message}</p>`;
            }
        };
        
        window.loadGallery = async function() {
            const gallery = document.getElementById('gallery');
            
            if (!window.firebaseImageStorage) {
                gallery.innerHTML = '<p class="text-red-500">❌ Firebase not available</p>';
                return;
            }
            
            gallery.innerHTML = '<p class="text-blue-500">📷 Loading gallery...</p>';
            
            try {
                const galleryHtml = await window.firebaseImageStorage.createImageGallery();
                gallery.innerHTML = galleryHtml;
            } catch (error) {
                gallery.innerHTML = `<p class="text-red-500">❌ Gallery error: ${error.message}</p>`;
            }
        };
    </script>
</body>
</html>'''
    
    with open('firestore_test.html', 'w', encoding='utf-8') as f:
        f.write(html_content)
    
    print("📄 Created test HTML file: firestore_test.html")

if __name__ == "__main__":
    print("🚀 Complete Integration Test - HuggingFace + Firestore")
    print("=" * 55)
    
    # Test backend
    backend_result = test_backend()
    
    # Create test HTML
    create_test_html()
    
    print("\n📋 Test Summary:")
    print("=" * 30)
    
    if backend_result:
        print("✅ Backend: Working")
        print("✅ Image Generation: Working (mock)")
        print("📄 Test HTML: Created")
        print("\n🎯 Next Steps:")
        print("1. Start working server: python working_server.py")
        print("2. Open firestore_test.html in browser")
        print("3. Test the complete integration!")
        print("\n💡 Note: Using mock images due to HF credit exhaustion")
    else:
        print("❌ Backend: Failed")
        print("💡 Check if server is running on port 5001")
    
    print(f"\n🔥 Firestore Integration: Ready for testing")
    print(f"📱 Test file: firestore_test.html")