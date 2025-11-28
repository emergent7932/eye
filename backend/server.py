from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Dict, Optional
import uuid
from datetime import datetime, timezone
import base64
import random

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

# Define Models
class DiseaseClass(BaseModel):
    name: str
    confidence: float
    severity: Optional[str] = None

class PredictionResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    model_type: str  # "oct_8class" or "eye_disease_6class"
    predicted_class: str
    confidence: float
    all_predictions: List[DiseaseClass]
    image_data: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    xai_heatmap: Optional[str] = None

class PredictionCreate(BaseModel):
    model_type: str
    image_data: str

# Disease classifications
OCT_8_CLASSES = [
    "Normal",
    "Diabetic Macular Edema (DME)",
    "Drusen",
    "Choroidal Neovascularization (CNV)",
    "Age-related Macular Degeneration (AMD)",
    "Macular Hole",
    "Central Serous Retinopathy (CSR)",
    "Epiretinal Membrane (ERM)"
]

EYE_DISEASE_6_CLASSES = [
    "Normal",
    "Glaucoma",
    "Cataract",
    "Diabetic Retinopathy",
    "Macular Degeneration",
    "Hypertensive Retinopathy"
]

def mock_cnn_prediction(model_type: str) -> tuple:
    """Mock CNN model prediction - simulates real model inference with realistic patterns"""
    classes = OCT_8_CLASSES if model_type == "oct_8class" else EYE_DISEASE_6_CLASSES
    
    # Create realistic disease probability distributions
    # Simulating common clinical patterns
    disease_patterns = {
        "oct_8class": {
            "Normal": [0.85, 0.05, 0.03, 0.02, 0.02, 0.01, 0.01, 0.01],
            "Diabetic Macular Edema (DME)": [0.08, 0.72, 0.05, 0.04, 0.03, 0.03, 0.03, 0.02],
            "Drusen": [0.12, 0.04, 0.68, 0.06, 0.04, 0.03, 0.02, 0.01],
            "Choroidal Neovascularization (CNV)": [0.05, 0.06, 0.08, 0.74, 0.03, 0.02, 0.01, 0.01],
            "Age-related Macular Degeneration (AMD)": [0.06, 0.05, 0.15, 0.08, 0.58, 0.04, 0.02, 0.02],
            "Macular Hole": [0.04, 0.03, 0.02, 0.03, 0.02, 0.82, 0.02, 0.02],
            "Central Serous Retinopathy (CSR)": [0.05, 0.04, 0.03, 0.02, 0.03, 0.02, 0.76, 0.05],
            "Epiretinal Membrane (ERM)": [0.06, 0.03, 0.02, 0.02, 0.03, 0.03, 0.04, 0.77]
        },
        "eye_disease_6class": {
            "Normal": [0.88, 0.04, 0.03, 0.02, 0.02, 0.01],
            "Glaucoma": [0.06, 0.78, 0.05, 0.04, 0.04, 0.03],
            "Cataract": [0.05, 0.04, 0.82, 0.03, 0.03, 0.03],
            "Diabetic Retinopathy": [0.04, 0.05, 0.03, 0.81, 0.04, 0.03],
            "Macular Degeneration": [0.07, 0.06, 0.04, 0.05, 0.72, 0.06],
            "Hypertensive Retinopathy": [0.05, 0.08, 0.03, 0.06, 0.05, 0.73]
        }
    }
    
    # Randomly select a primary disease pattern
    pattern_key = model_type
    disease_name = random.choice(list(disease_patterns[pattern_key].keys()))
    base_confidences = disease_patterns[pattern_key][disease_name].copy()
    
    # Add small random variations to make it realistic
    confidences = [max(0.001, conf + random.uniform(-0.03, 0.03)) for conf in base_confidences]
    
    # Re-normalize to sum to 1.0
    total = sum(confidences)
    confidences = [c / total for c in confidences]
    
    predictions = [
        DiseaseClass(
            name=classes[i],
            confidence=round(confidences[i], 4),
            severity="High" if confidences[i] > 0.7 and classes[i] != "Normal" else "Medium" if confidences[i] > 0.4 else "Low"
        )
        for i in range(len(classes))
    ]
    
    predictions.sort(key=lambda x: x.confidence, reverse=True)
    
    return predictions[0].name, predictions[0].confidence, predictions

def generate_xai_heatmap() -> str:
    """Generate mock XAI heatmap data"""
    # In production, this would be GradCAM/LIME visualization
    return "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iIzAwMDAwMCIgb3BhY2l0eT0iMC4zIi8+PGNpcmNsZSBjeD0iMTAwIiBjeT0iMTAwIiByPSI0MCIgZmlsbD0iI2ZmMDAwMCIgb3BhY2l0eT0iMC42Ii8+PC9zdmc+"

@api_router.get("/")
async def root():
    return {"message": "Retinal Disease Detection API", "models": ["oct_8class", "eye_disease_6class"]}

@api_router.post("/predict", response_model=PredictionResult)
async def predict_disease(input: PredictionCreate):
    """Predict retinal disease from uploaded image"""
    try:
        predicted_class, confidence, all_predictions = mock_cnn_prediction(input.model_type)
        xai_heatmap = generate_xai_heatmap()
        
        result = PredictionResult(
            model_type=input.model_type,
            predicted_class=predicted_class,
            confidence=confidence,
            all_predictions=all_predictions,
            image_data=input.image_data,
            xai_heatmap=xai_heatmap
        )
        
        # Save to database
        doc = result.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.predictions.insert_one(doc)
        
        return result
    except Exception as e:
        logging.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/predictions", response_model=List[PredictionResult])
async def get_predictions():
    """Get all prediction history"""
    predictions = await db.predictions.find({}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    
    for pred in predictions:
        if isinstance(pred['timestamp'], str):
            pred['timestamp'] = datetime.fromisoformat(pred['timestamp'])
    
    return predictions

@api_router.delete("/predictions/{prediction_id}")
async def delete_prediction(prediction_id: str):
    """Delete a prediction by ID"""
    result = await db.predictions.delete_one({"id": prediction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Prediction not found")
    return {"message": "Prediction deleted successfully"}

@api_router.get("/stats")
async def get_statistics():
    """Get platform statistics"""
    total_scans = await db.predictions.count_documents({})
    
    # Get disease distribution
    pipeline = [
        {"$group": {"_id": "$predicted_class", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    disease_dist = await db.predictions.aggregate(pipeline).to_list(100)
    
    return {
        "total_scans": total_scans,
        "disease_distribution": disease_dist,
        "models_available": 2
    }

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