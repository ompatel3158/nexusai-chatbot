# 🚀 SAM (Segment Anything Model) Setup Guide

## Overview
The segmentation endpoint now supports **two methods**:
1. **SAM (Segment Anything)** - Local, high-quality, fast (recommended for local dev)
2. **HuggingFace API** - Cloud-based, slower, but works on Render free tier

## Architecture

```
┌─────────────────────────────────────────┐
│  Segmentation Request from Frontend     │
└────────────────┬────────────────────────┘
                 │
                 ▼
        ┌────────────────────┐
        │   Is SAM Available? │
        └────────┬────────────┘
                 │
        ┌────────┴────────┐
        │                 │
       YES               NO
        │                 │
        ▼                 ▼
┌───────────────┐  ┌─────────────────┐
│  Use SAM      │  │  Use HuggingFace│
│  (Local GPU)  │  │  API (Cloud)    │
│  Fast & Free  │  │  Slower & Limits│
└───────┬───────┘  └────────┬────────┘
        │                   │
        └───────────┬───────┘
                    │
                    ▼
         ┌──────────────────────┐
         │  Generate Colored    │
         │  Segmentation Masks  │
         └──────────┬───────────┘
                    │
                    ▼
         ┌──────────────────────┐
         │  Return 3 Images:    │
         │  1. Original         │
         │  2. Color Mask       │
         │  3. Overlay          │
         └──────────────────────┘
```

---

## Option 1: Local SAM Setup (Development)

### Prerequisites
- Python 3.8+
- 8GB+ RAM
- GPU with CUDA (optional but recommended)
- ~3GB disk space for model

### Step 1: Install PyTorch with CUDA

```powershell
# Visit https://pytorch.org/get-started/locally/
# Select your CUDA version and copy command

# Example for CUDA 11.8:
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118

# Or CPU-only version:
pip install torch torchvision
```

### Step 2: Install SAM

```powershell
# Install Segment Anything
pip install git+https://github.com/facebookresearch/segment-anything.git

# Install additional dependencies
pip install opencv-python matplotlib pycocotools
```

### Step 3: Download Model Checkpoint

Choose one model based on your needs:

| Model | Size | Quality | Speed | Download |
|-------|------|---------|-------|----------|
| **ViT-H** | 2.4GB | ⭐⭐⭐⭐⭐ | Medium | [Download](https://dl.fbaipublicfiles.com/segment_anything/sam_vit_h_4b8939.pth) |
| **ViT-L** | 1.2GB | ⭐⭐⭐⭐ | Fast | [Download](https://dl.fbaipublicfiles.com/segment_anything/sam_vit_l_0b3195.pth) |
| **ViT-B** | 375MB | ⭐⭐⭐ | ⚡ Very Fast | [Download](https://dl.fbaipublicfiles.com/segment_anything/sam_vit_b_01ec64.pth) |

**Recommended**: ViT-H for best quality

```powershell
# Download using PowerShell
cd "b:\My personal Project\chatbot hackathon"
mkdir models -ErrorAction SilentlyContinue

# Download ViT-H (best quality)
Invoke-WebRequest -Uri "https://dl.fbaipublicfiles.com/segment_anything/sam_vit_h_4b8939.pth" -OutFile "models\sam_vit_h_4b8939.pth"
```

### Step 4: Set Environment Variables

```powershell
# Temporary (current session only)
$env:SAM_CHECKPOINT_PATH = "b:\My personal Project\chatbot hackathon\models\sam_vit_h_4b8939.pth"
$env:SAM_MODEL_TYPE = "vit_h"

# Permanent (add to your profile)
[System.Environment]::SetEnvironmentVariable('SAM_CHECKPOINT_PATH', 'b:\My personal Project\chatbot hackathon\models\sam_vit_h_4b8939.pth', 'User')
[System.Environment]::SetEnvironmentVariable('SAM_MODEL_TYPE', 'vit_h', 'User')
```

### Step 5: Test SAM

```powershell
# Start server
cd "b:\My personal Project\chatbot hackathon"
python simple_secure_server.py

# Look for this in logs:
# ✅ SAM (Segment Anything) initialized successfully on cuda
# Model: vit_h, Checkpoint: models\sam_vit_h_4b8939.pth
```

---

## Option 2: HuggingFace API (Cloud Deployment)

### For Render.com Deployment

**Pros:**
- ✅ No GPU needed
- ✅ Small deployment size
- ✅ Works on free tier

**Cons:**
- ❌ Slower (15-30 seconds)
- ❌ API rate limits
- ❌ Requires API key

### Setup

1. Get HuggingFace API key (already done)
2. Add to Render environment variables
3. Deploy normally - SAM dependencies are commented out in `requirements.txt`

---

## Performance Comparison

| Method | Speed | Quality | Cost | Best For |
|--------|-------|---------|------|----------|
| **SAM (GPU)** | ⚡ 2-5s | ⭐⭐⭐⭐⭐ | Free | Local development |
| **SAM (CPU)** | 🐌 30-60s | ⭐⭐⭐⭐⭐ | Free | No GPU available |
| **HuggingFace** | 🚶 15-30s | ⭐⭐⭐⭐ | Free tier | Cloud deployment |

---

## How It Works

### SAM Segmentation Process

1. **Load Image**: Convert base64 → numpy array
2. **Generate Masks**: SAM automatically finds all objects
3. **Filter Masks**: Remove small noise (< 0.1% of image)
4. **Color Mapping**: Assign vibrant colors to each segment
5. **Create Visualizations**:
   - Pure color mask
   - 50% overlay with original
6. **Return Results**: 3 images + metadata

### Output Format

```json
{
  "success": true,
  "segmented_image": "data:image/png;base64,...",  // Overlay
  "mask_only": "data:image/png;base64,...",        // Pure mask
  "model": "SAM (Segment Anything Model)",
  "detected_classes": {
    "segment_1": {
      "color": [0, 119, 182],
      "score": 0.98,
      "area": 125000
    },
    "segment_2": {
      "color": [255, 140, 0],
      "score": 0.95,
      "area": 89000
    }
  },
  "message": "SAM segmentation completed with 12 segments"
}
```

---

## Troubleshooting

### ❌ "SAM checkpoint not found"

**Solution**:
```powershell
# Check path
Test-Path "b:\My personal Project\chatbot hackathon\models\sam_vit_h_4b8939.pth"

# If false, download again:
Invoke-WebRequest -Uri "https://dl.fbaipublicfiles.com/segment_anything/sam_vit_h_4b8939.pth" -OutFile "models\sam_vit_h_4b8939.pth"
```

### ❌ "Import 'torch' could not be resolved"

**Solution**:
```powershell
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
```

### ❌ "Import 'segment_anything' could not be resolved"

**Solution**:
```powershell
pip install git+https://github.com/facebookresearch/segment-anything.git
```

### ⚠️ "SAM running on CPU (slow)"

**Cause**: CUDA not available

**Solutions**:
1. Install CUDA-enabled PyTorch
2. Check GPU drivers
3. Or accept slower CPU performance

```powershell
# Check CUDA availability
python -c "import torch; print(f'CUDA available: {torch.cuda.is_available()}')"
```

### 🐌 "Segmentation taking too long"

**SAM on CPU**: 30-60 seconds (normal)
**SAM on GPU**: 2-5 seconds (expected)
**HuggingFace API**: 15-30 seconds (normal)

**Solutions**:
- Use GPU for SAM
- Use smaller model (vit_b instead of vit_h)
- Use HuggingFace API as fallback

---

## Deployment Strategy

### Development (Local)

```powershell
# Install SAM locally
pip install -r requirements_sam_local.txt

# Download model
Invoke-WebRequest -Uri "https://dl.fbaipublicfiles.com/segment_anything/sam_vit_h_4b8939.pth" -OutFile "models\sam_vit_h_4b8939.pth"

# Set environment
$env:SAM_CHECKPOINT_PATH = "models\sam_vit_h_4b8939.pth"
$env:SAM_MODEL_TYPE = "vit_h"

# Run server
python simple_secure_server.py

# Server will use SAM for segmentation
```

### Production (Render.com)

```powershell
# Use regular requirements.txt (SAM commented out)
# Server will automatically fall back to HuggingFace API

# Make sure HUGGINGFACE_API_KEY is set in Render environment
```

---

## Frontend Usage

No changes needed! The frontend automatically:
1. Sends segmentation request
2. Backend chooses SAM or HuggingFace
3. Displays beautiful colored masks

```javascript
// Frontend automatically works with both
// Just click "🎯 Segment" button
```

---

## Example Results

### SAM Output (Automatic Segmentation)

```
🎯 SAM (Segment Anything Model) for automatic mask generation
📊 SAM generated 47 masks
  ✓ Segment 1: area=125000, stability=0.98, color=RGB(0, 119, 182)
  ✓ Segment 2: area=89000, stability=0.95, color=RGB(0, 180, 216)
  ✓ Segment 3: area=67000, stability=0.92, color=RGB(34, 139, 34)
  ...
✅ SAM segmentation completed with 12 segments
```

### Visualization

- **Segment 1** (🟦 Blue): Large water body
- **Segment 2** (🟦 Light Blue): Sky
- **Segment 3** (🟢 Green): Vegetation
- **Segment 4** (🟧 Orange): Buildings
- **Segment 5** (⬜ Gray): Roads
- And more...

---

## Model Checkpoints Reference

### Download Links

```bash
# ViT-H (2.4GB) - Highest quality
wget https://dl.fbaipublicfiles.com/segment_anything/sam_vit_h_4b8939.pth

# ViT-L (1.2GB) - Good balance
wget https://dl.fbaipublicfiles.com/segment_anything/sam_vit_l_0b3195.pth

# ViT-B (375MB) - Fastest
wget https://dl.fbaipublicfiles.com/segment_anything/sam_vit_b_01ec64.pth
```

### Environment Variables

```powershell
# For ViT-H
$env:SAM_CHECKPOINT_PATH = "models\sam_vit_h_4b8939.pth"
$env:SAM_MODEL_TYPE = "vit_h"

# For ViT-L
$env:SAM_CHECKPOINT_PATH = "models\sam_vit_l_0b3195.pth"
$env:SAM_MODEL_TYPE = "vit_l"

# For ViT-B
$env:SAM_CHECKPOINT_PATH = "models\sam_vit_b_01ec64.pth"
$env:SAM_MODEL_TYPE = "vit_b"
```

---

## Code Changes Summary

### Backend (`simple_secure_server.py`)

1. ✅ Added SAM initialization on startup
2. ✅ Auto-detects if SAM available
3. ✅ Uses SAM if available, falls back to HuggingFace
4. ✅ Generates colored masks from SAM output
5. ✅ Returns 3 images + segment metadata

### Frontend (`index_java.js`)

- ✅ No changes needed!
- Works with both SAM and HuggingFace automatically

### Requirements

- `requirements.txt`: Base dependencies (cloud-ready)
- `requirements_sam_local.txt`: SAM dependencies (local dev)

---

## Quick Start

### Local Development with SAM

```powershell
# 1. Install dependencies
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
pip install git+https://github.com/facebookresearch/segment-anything.git

# 2. Download model (2.4GB)
mkdir models
Invoke-WebRequest -Uri "https://dl.fbaipublicfiles.com/segment_anything/sam_vit_h_4b8939.pth" -OutFile "models\sam_vit_h_4b8939.pth"

# 3. Set environment
$env:SAM_CHECKPOINT_PATH = "models\sam_vit_h_4b8939.pth"
$env:SAM_MODEL_TYPE = "vit_h"

# 4. Run server
python simple_secure_server.py

# 5. Test in browser
# Upload image → Click "🎯 Segment" → See colored masks in 2-5 seconds!
```

### Cloud Deployment (Render.com)

```powershell
# 1. Commit code (SAM dependencies already commented out)
git add .
git commit -m "Add SAM support with HuggingFace fallback"
git push

# 2. Render auto-deploys
# 3. Uses HuggingFace API automatically
# 4. Works perfectly on free tier!
```

---

## Status

✅ SAM integration complete with automatic fallback
✅ Colored mask generation working
✅ Frontend compatible with both methods
✅ Local development ready (just download model)
✅ Cloud deployment ready (uses HuggingFace)
🚀 Ready to use!

---

*Created: October 14, 2024*
*Feature: SAM (Segment Anything Model) Integration*
