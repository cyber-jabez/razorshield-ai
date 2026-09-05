"""
Independent Model Evaluation script on held-out test set for RazorShield AI
"""

import os
import json
import joblib
import pandas as pd
from sklearn.metrics import classification_report, roc_curve, precision_recall_curve
from feature_engineering import FEATURE_COLUMNS
from train import compute_detailed_metrics

def evaluate_saved_model():
    model_path = "ml/models/fraud_detector_xgb.joblib"
    test_path = "ml/artifacts/held_out_test_set.csv"
    
    if not os.path.exists(model_path) or not os.path.exists(test_path):
        print("Model or test set artifact missing. Please run train.py first.")
        return

    print("Loading saved XGBoost model and held-out test set...")
    model = joblib.load(model_path)
    test_df = pd.read_csv(test_path)

    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df["is_fraud"].values

    test_prob = model.predict_proba(X_test)[:, 1]
    test_pred = (test_prob >= 0.5).astype(int)

    metrics = compute_detailed_metrics(y_test, test_pred, test_prob)
    print("\n--- HELD-OUT TEST SET EVALUATION RESULTS ---")
    print(f"Total Test Samples: {len(y_test)}")
    print(f"Precision:          {metrics['precision']:.4f}")
    print(f"Recall:             {metrics['recall']:.4f}")
    print(f"F1 Score:           {metrics['f1']:.4f}")
    print(f"ROC-AUC:            {metrics['roc_auc']:.4f}")
    print(f"False Positive Rate:{metrics['false_positive_rate']:.4f}")
    print(f"False Negative Rate:{metrics['false_negative_rate']:.4f}")
    print(f"Confusion Matrix:   {metrics['confusion_matrix']}")
    
    # Save standalone evaluation summary
    with open("ml/artifacts/evaluation_summary.json", "w") as f:
        json.dump(metrics, f, indent=2)

if __name__ == "__main__":
    evaluate_saved_model()
