"""
Feature Engineering Pipeline for RazorShield AI
Standardizes transformations for both training batch data and single real-time inference transactions.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple, List

FEATURE_COLUMNS = [
    "transaction_amount",
    "account_age_days",
    "transactions_last_24h",
    "failed_attempts",
    "device_age_days",
    "distance_from_last_location",
    "previous_transaction_amount",
    "customer_avg_amount",
    "amount_to_avg_ratio",
    "velocity_score",
    "unusual_time",
    "new_device",
    "location_change",
    "chargeback_history",
    "customer_transaction_count",
    "payment_method_CARD",
    "payment_method_UPI",
    "payment_method_NETBANKING",
    "payment_method_WALLET",
    "payment_method_EMI"
]

def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Apply robust feature engineering transformations to a transaction dataframe.
    """
    df_feat = df.copy()
    
    # Amount ratios and differentials
    if "customer_avg_amount" in df_feat.columns and "transaction_amount" in df_feat.columns:
        df_feat["amount_to_avg_ratio"] = df_feat["transaction_amount"] / df_feat["customer_avg_amount"].clip(lower=1.0)
    else:
        df_feat["amount_to_avg_ratio"] = 1.0

    if "previous_transaction_amount" not in df_feat.columns:
        df_feat["previous_transaction_amount"] = df_feat["customer_avg_amount"] if "customer_avg_amount" in df_feat.columns else df_feat["transaction_amount"]

    # One-hot encode payment methods
    for method in ["CARD", "UPI", "NETBANKING", "WALLET", "EMI"]:
        col = f"payment_method_{method}"
        if "payment_method" in df_feat.columns:
            df_feat[col] = (df_feat["payment_method"] == method).astype(int)
        else:
            df_feat[col] = 0

    # Ensure all required features exist with default fallbacks
    defaults = {
        "transaction_amount": 1000.0,
        "account_age_days": 180,
        "transactions_last_24h": 1,
        "failed_attempts": 0,
        "device_age_days": 60,
        "distance_from_last_location": 0.0,
        "previous_transaction_amount": 1000.0,
        "customer_avg_amount": 1000.0,
        "amount_to_avg_ratio": 1.0,
        "velocity_score": 10.0,
        "unusual_time": 0,
        "new_device": 0,
        "location_change": 0,
        "chargeback_history": 0,
        "customer_transaction_count": 20
    }
    
    for col, default_val in defaults.items():
        if col not in df_feat.columns:
            df_feat[col] = default_val
        else:
            df_feat[col] = df_feat[col].fillna(default_val)
            
    # Explicit column selection and ordering
    return df_feat[FEATURE_COLUMNS]

def prepare_single_transaction_features(txn_dict: Dict[str, Any]) -> pd.DataFrame:
    """
    Convert a single live incoming transaction dict into the exact feature matrix format.
    """
    df = pd.DataFrame([txn_dict])
    return engineer_features(df)
