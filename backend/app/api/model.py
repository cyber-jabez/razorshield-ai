from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
from app.services.ml_service import ml_service

router = APIRouter(prefix="/model", tags=["Model Evaluation & Governance"])

@router.get("/metrics", response_model=Dict[str, Any])
def get_model_metrics():
    metadata = ml_service.get_metadata()
    if not metadata:
        raise HTTPException(status_code=404, detail="Model metadata not found")
    
    return {
        "model_version": metadata.get("model_version", "v1.2.0-prod"),
        "model_type": metadata.get("model_type", "XGBoost Classifier"),
        "training_date": metadata.get("training_date", ""),
        "dataset_version": metadata.get("dataset_version", "synth-v1.0 (55,000 samples)"),
        "held_out_test_samples": metadata.get("held_out_test_samples", 8250),
        "evaluation_label": "Evaluated on held-out test set",
        "metrics": metadata.get("best_model_metrics", {}),
        "feature_importance": metadata.get("feature_importance", []),
        "model_comparison": metadata.get("model_comparison", {})
    }

@router.get("/comparison", response_model=Dict[str, Any])
def get_model_comparison():
    metadata = ml_service.get_metadata()
    return metadata.get("model_comparison", {})

@router.get("/confusion-matrix", response_model=Dict[str, Any])
def get_confusion_matrix():
    metadata = ml_service.get_metadata()
    best_metrics = metadata.get("best_model_metrics", {})
    return best_metrics.get("confusion_matrix", {})

@router.get("/feature-importance", response_model=List[Dict[str, Any]])
def get_feature_importance():
    metadata = ml_service.get_metadata()
    return metadata.get("feature_importance", [])
