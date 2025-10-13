# Firebase Setup Guide for Image Storage

## 🔥 Firebase Configuration Steps

### 1. Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter project name (e.g., "chatbot-image-storage")
4. Enable Google Analytics (optional)
5. Create project

### 2. Enable Firebase Storage
1. In your Firebase project console, go to "Storage" in left sidebar
2. Click "Get started"
3. Choose "Start in test mode" for now (you can secure later)
4. Select a storage location (choose closest to your users)
5. Click "Done"

### 3. Get Firebase Configuration
1. Go to Project Settings (gear icon → Project settings)
2. Scroll down to "Your apps" section
3. Click "Web app" icon (`</>`)
4. Enter app nickname (e.g., "chatbot-web")
5. Click "Register app"
6. Copy the configuration object

### 4. Update Configuration Files

**A. Update `.env` file:**
```bash
# Firebase Configuration
FIREBASE_API_KEY=your_api_key_here
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
```

**B. Update `firebase-config.js`:**
Replace the `firebaseConfig` object with your actual values:

```javascript
const firebaseConfig = {
    apiKey: "AIza...", // Your API key
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project-id", 
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcd..."
};
```

### 5. Configure Storage Rules (Optional but Recommended)

In Firebase Console → Storage → Rules, you can update security rules:

```javascript
// Allow authenticated users to upload images
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /generated-images/{allPaths=**} {
      allow read: if true; // Public read access
      allow write: if request.auth != null; // Authenticated write
    }
  }
}
```

Or for testing (less secure):
```javascript
// Allow all access (for testing only)
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    allow read, write: if true;
  }
}
```

### 6. Test the Integration

1. Start your server: `python simple_secure_server.py`
2. Open your chatbot in browser
3. Ask for image generation: "Generate an image of a sunset"
4. Check Firebase Console → Storage to see uploaded images

## 📁 Storage Structure

Images will be stored with this structure:
```
generated-images/
├── 2025-09-28T12-30-45-123Z_beautiful_sunset_over_mountains.png
├── 2025-09-28T12-35-10-456Z_astronaut_riding_horse.png
└── ...
```

Each image includes metadata:
- `prompt`: Original text prompt
- `model`: AI model used
- `generated_at`: Timestamp
- `generated_by`: Source application

## 🔒 Security Best Practices

1. **Authentication**: Enable Firebase Authentication for production
2. **Storage Rules**: Restrict write access to authenticated users
3. **Quota Management**: Set up billing alerts and quotas
4. **CORS**: Configure CORS settings for your domain

## 💰 Cost Considerations

Firebase Storage pricing (as of 2024):
- **Free tier**: 5GB storage, 1GB/day downloads
- **Paid tier**: $0.026/GB/month storage, $0.12/GB downloads

For a chatbot generating ~100 images/day at ~500KB each:
- Storage: ~1.5GB/month = ~$0.04/month
- Downloads: Varies by usage

## 🚀 Ready to Use!

Once configured, your chatbot will:
1. ✅ Generate images with HuggingFace FLUX.1-schnell
2. ✅ Automatically upload to Firebase Storage
3. ✅ Display images with Firebase URLs (faster loading)
4. ✅ Include metadata and timestamps
5. ✅ Fallback to local display if Firebase fails

## 🔧 Troubleshooting

**Issue**: Firebase not loading
- Check browser console for errors
- Verify configuration values in `firebase-config.js`
- Ensure Firebase project has Storage enabled

**Issue**: Upload permission denied
- Check Storage Rules in Firebase Console
- Ensure rules allow write access

**Issue**: Images not displaying
- Check network tab for failed requests
- Verify Storage Rules allow read access
- Check CORS configuration

**Issue**: Quota exceeded
- Check Firebase Console → Usage
- Consider upgrading to paid plan or optimizing image sizes

---

🎉 **You're all set!** Your AI chatbot now has professional image storage with Firebase!