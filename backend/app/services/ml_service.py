import os
import json
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple
from app.config import settings
import sys

# Add project root to sys.path so ml.feature_engineering is importable anywhere
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../")))
from ml.feature_engineering import engineer_features, FEATURE_COLUMNS

class MLService:
    def __init__(self):
        self.model = None
        self.metadata = {}
        self._load_model_and_metadata()

    def _load_model_and_metadata(self):
        # Locate model path relative to project root or configured path
        possible_model_paths = [
            settings.MODEL_PATH,
            os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../ml/models/fraud_detector_xgb.joblib")),
            "ml/models/fraud_detector_xgb.joblib"
        ]
        
        for p in possible_model_paths:
            if os.path.exists(p):
                try:
                    self.model = joblib.load(p)
                    print(f"[MLService] Loaded model from: {p}")
                    break
                except Exception as e:
                    print(f"[MLService] Error loading model from {p}: {e}")

        possible_meta_paths = [
            settings.METADATA_PATH,
            os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../ml/artifacts/model_metadata.json")),
            "ml/artifacts/model_metadata.json"
        ]
        
        for mp in possible_meta_paths:
            if os.path.exists(mp):
                try:
                    with open(mp, "r") as f:
                        self.metadata = json.load(f)
                    print(f"[MLService] Loaded metadata from: {mp}")
                    break
                except Exception as e:
                    print(f"[MLService] Error loading metadata from {mp}: {e}")

    def predict_fraud_probability(self, txn_data: Dict[str, Any]) -> float:
        """
        Run inference on a single transaction dictionary and return fraud probability [0.0 - 1.0].
        """
        if self.model is None:
            # Fallback heuristic calculation if model not yet trained or loaded
            return self._heuristic_fallback(txn_data)

        df = pd.DataFrame([txn_data])
        X = engineer_features(df)
        
        try:
            prob = float(self.model.predict_proba(X)[0, 1])
            return prob
        except Exception as e:
            print(f"[MLService] Inference exception: {e}, falling back to heuristic")
            return self._heuristic_fallback(txn_data)

    def _heuristic_fallback(self, txn_data: Dict[str, Any]) -> float:
        amount = txn_data.get("transaction_amount", 1000.0)
        cust_avg = txn_data.get("customer_avg_amount", 1000.0)
        ratio = amount / max(1.0, cust_avg)
        failed = txn_data.get("failed_attempts", 0)
        new_dev = txn_data.get("new_device", 0)
        
        score = 0.05
        if ratio > 5.0:
            score += 0.4
        if new_dev:
            score += 0.25
        if failed >= 3:
            score += 0.25
        return min(0.99, score)

    def get_metadata(self) -> Dict[str, Any]:
        return self.metadata

ml_service = MLService()
