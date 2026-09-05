import pytest
import os
import pandas as pd
import numpy as np
import joblib

from ml.generate_dataset import generate_synthetic_transactions
from ml.feature_engineering import engineer_features, FEATURE_COLUMNS
from ml.train import compute_detailed_metrics

def test_dataset_generation_shape_and_classes():
    df = generate_synthetic_transactions(num_samples=1000)
    assert len(df) == 1000
    assert "is_fraud" in df.columns
    assert "transaction_amount" in df.columns
    fraud_count = df["is_fraud"].sum()
    assert fraud_count > 0, "Synthetic dataset should contain fraud cases"
    assert fraud_count < 1000, "Dataset should contain legitimate transactions"

def test_feature_engineering_columns():
    sample = {
        "transaction_amount": 5000.0,
        "account_age_days": 180,
        "transactions_last_24h": 2,
        "failed_attempts": 1,
        "device_age_days": 45,
        "distance_from_last_location": 0.0,
        "previous_transaction_amount": 4000.0,
        "customer_avg_amount": 4500.0,
        "velocity_score": 25.0,
        "unusual_time": 0,
        "new_device": 0,
        "location_change": 0,
        "chargeback_history": 0,
        "customer_transaction_count": 30,
        "payment_method": "CARD"
    }
    df = pd.DataFrame([sample])
    X = engineer_features(df)
    assert list(X.columns) == FEATURE_COLUMNS
    assert X.shape == (1, len(FEATURE_COLUMNS))
    assert not X.isnull().values.any(), "Features should have no NaNs"

def test_model_loading_and_prediction_shape():
    model_path = "ml/models/fraud_detector_xgb.joblib"
    assert os.path.exists(model_path), "Model artifact must exist on disk"
    model = joblib.load(model_path)
    
    # Test feature matrix
    dummy_input = np.zeros((3, len(FEATURE_COLUMNS)))
    probs = model.predict_proba(dummy_input)
    assert probs.shape == (3, 2)
    assert np.all(probs >= 0.0) and np.all(probs <= 1.0)

def test_metric_computation_correctness():
    y_true = np.array([0, 0, 1, 1])
    y_pred = np.array([0, 0, 1, 1])
    y_prob = np.array([0.1, 0.2, 0.9, 0.85])
    m = compute_detailed_metrics(y_true, y_pred, y_prob)
    assert m["precision"] == 1.0
    assert m["recall"] == 1.0
    assert m["f1"] == 1.0
    assert m["false_positive_rate"] == 0.0
    assert m["false_negative_rate"] == 0.0
