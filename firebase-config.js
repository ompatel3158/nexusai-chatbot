// Firebase Configuration for Image Storage using Firestore (FREE!)
// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    getDocs, 
    doc, 
    getDoc,
    deleteDoc,
    query,
    orderBy,
    limit,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  piKey: "AIzaSyCoHNvI83ODZmkcgnsZYN1FHvVnX7_Zz-U",
  authDomain: "chat-bot-ssip.firebaseapp.com",
  projectId: "chat-bot-ssip",
  storageBucket: "chat-bot-ssip.firebasestorage.app",
  messagingSenderId: "52548020388",
  appId: "1:52548020388:web:1eb0134cecd45881f39e31",
  measurementId: "G-78EYJBDFF9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Firebase Firestore Image Storage Functions (FREE!)
class FirebaseImageStorage {
    constructor() {
        this.db = db;
        this.collectionName = 'generated-images';
    }

    /**
     * Save base64 image to Firestore Database
     * @param {string} base64Data - Base64 image data
     * @param {string} prompt - The prompt used to generate the image
     * @param {string} model - The model used for generation
     * @returns {Promise<Object>} Save result with document ID
     */
    async uploadImage(base64Data, prompt, model = 'unknown') {
        try {
            console.log('🔥 Saving image to Firestore Database...');
            
            // Clean base64 data
            const base64Clean = base64Data.replace(/^data:image\/[^;]+;base64,/, '');
            
            // Calculate approximate size
            const imageSize = Math.round((base64Clean.length * 3) / 4);
            
            // Prepare document data
            const imageDoc = {
                prompt: prompt,
                model: model,
                imageData: base64Clean, // Store base64 data directly
                contentType: 'image/png',
                size: imageSize,
                generatedAt: serverTimestamp(),
                generatedBy: 'AI Chatbot',
                createdAt: new Date().toISOString(),
                tags: this.extractTags(prompt)
            };
            
            // Add document to Firestore
            const docRef = await addDoc(collection(this.db, this.collectionName), imageDoc);
            console.log('✅ Image saved to Firestore with ID:', docRef.id);
            
            // Create a data URL for immediate display
            const dataUrl = `data:image/png;base64,${base64Clean}`;
            
            return {
                success: true,
                documentId: docRef.id,
                dataUrl: dataUrl,
                firestoreUrl: `${window.location.origin}/image/${docRef.id}`, // Custom URL
                size: imageSize,
                prompt: prompt,
                model: model
            };
            
        } catch (error) {
            console.error('❌ Firestore save error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Extract tags from prompt for better searchability
     * @param {string} prompt - The image generation prompt
     * @returns {Array} Array of tags
     */
    extractTags(prompt) {
        const commonWords = ['a', 'an', 'the', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
        return prompt
            .toLowerCase()
            .replace(/[^\w\s]/g, '') // Remove punctuation
            .split(/\s+/)
            .filter(word => word.length > 2 && !commonWords.includes(word))
            .slice(0, 10); // Limit to 10 tags
    }

    /**
     * Get image from Firestore by document ID
     * @param {string} documentId - Firestore document ID
     * @returns {Promise<Object>} Image data
     */
    async getImage(documentId) {
        try {
            const docRef = doc(this.db, this.collectionName, documentId);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
                const data = docSnap.data();
                return {
                    success: true,
                    id: documentId,
                    dataUrl: `data:image/png;base64,${data.imageData}`,
                    ...data
                };
            } else {
                return {
                    success: false,
                    error: 'Image not found'
                };
            }
        } catch (error) {
            console.error('❌ Firestore get error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get recent images from Firestore
     * @param {number} limitCount - Number of images to retrieve
     * @returns {Promise<Array>} Array of recent images
     */
    async getRecentImages(limitCount = 10) {
        try {
            const q = query(
                collection(this.db, this.collectionName),
                orderBy('generatedAt', 'desc'),
                limit(limitCount)
            );
            
            const querySnapshot = await getDocs(q);
            const images = [];
            
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                images.push({
                    id: doc.id,
                    dataUrl: `data:image/png;base64,${data.imageData}`,
                    ...data
                });
            });
            
            return {
                success: true,
                images: images,
                count: images.length
            };
        } catch (error) {
            console.error('❌ Firestore query error:', error);
            return {
                success: false,
                error: error.message,
                images: []
            };
        }
    }

    /**
     * Delete image from Firestore
     * @param {string} documentId - Document ID to delete
     * @returns {Promise<boolean>} Success status
     */
    async deleteImage(documentId) {
        try {
            await deleteDoc(doc(this.db, this.collectionName, documentId));
            console.log('🗑️ Image deleted successfully');
            return true;
        } catch (error) {
            console.error('❌ Firestore delete error:', error);
            return false;
        }
    }

    /**
     * Save image and return formatted response for chat
     * @param {string} base64Data - Base64 image data
     * @param {string} prompt - Generation prompt
     * @param {string} model - Model used
     * @returns {Promise<Object>} Formatted response
     */
    async uploadAndFormat(base64Data, prompt, model = 'unknown') {
        const saveResult = await this.uploadImage(base64Data, prompt, model);
        
        if (saveResult.success) {
            return {
                success: true,
                imageUrl: saveResult.dataUrl, // Use data URL for immediate display
                documentId: saveResult.documentId,
                firestoreUrl: saveResult.firestoreUrl,
                metadata: {
                    prompt: prompt,
                    model: model,
                    documentId: saveResult.documentId,
                    size: saveResult.size,
                    savedAt: new Date().toISOString()
                },
                message: `Image saved to Firestore successfully! Size: ${(saveResult.size / 1024).toFixed(1)} KB | Doc ID: ${saveResult.documentId}`
            };
        } else {
            return {
                success: false,
                imageUrl: `data:image/png;base64,${base64Data}`,
                error: saveResult.error,
                message: `Firestore save failed: ${saveResult.error}. Displaying image locally.`
            };
        }
    }

    /**
     * Create a gallery view of recent images
     * @returns {Promise<string>} HTML string for gallery
     */
    async createImageGallery() {
        try {
            const recentImages = await this.getRecentImages(6);
            
            if (!recentImages.success || recentImages.images.length === 0) {
                return '<p class="text-gray-500">No images found in gallery.</p>';
            }

            let galleryHtml = '<div class="image-gallery grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">';
            
            recentImages.images.forEach((image, index) => {
                const truncatedPrompt = image.prompt.length > 50 
                    ? image.prompt.substring(0, 50) + '...' 
                    : image.prompt;
                
                galleryHtml += `
                    <div class="gallery-item border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                        <img src="${image.dataUrl}" alt="${image.prompt}" class="w-full h-32 object-cover cursor-pointer" 
                             onclick="window.showFullImage('${image.dataUrl}', '${image.prompt.replace(/'/g, "\\'")}')">
                        <div class="p-2">
                            <p class="text-xs text-gray-600 dark:text-gray-400 truncate" title="${image.prompt}">
                                ${truncatedPrompt}
                            </p>
                            <p class="text-xs text-gray-500 mt-1">${image.model}</p>
                        </div>
                    </div>
                `;
            });
            
            galleryHtml += '</div>';
            return galleryHtml;
            
        } catch (error) {
            console.error('❌ Gallery creation error:', error);
            return '<p class="text-red-500">Error loading image gallery.</p>';
        }
    }
}


// Helper function to show full image in modal
window.showFullImage = function(dataUrl, prompt) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="max-w-4xl max-h-full p-4">
            <div class="bg-white dark:bg-gray-800 rounded-lg p-4">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="text-lg font-semibold dark:text-white">Generated Image</h3>
                    <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>
                <img src="${dataUrl}" alt="${prompt}" class="max-w-full max-h-96 mx-auto rounded">
                <p class="text-sm text-gray-600 dark:text-gray-400 mt-2">${prompt}</p>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
};

// Export for use in main application
window.FirebaseImageStorage = FirebaseImageStorage;

// Export individual functions for modular use
window.firebaseImageStorage = new FirebaseImageStorage();

console.log('🔥 Firebase Firestore Image Storage initialized successfully!');