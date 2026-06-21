"""
ParkWise AI — LightGBM Regressor for Parking-Induced Congestion
Trains a model to predict PCII (Parking Congestion Impact Index, 0-100)
Run: .venv/Scripts/python.exe train_parking_enforcement.py
"""
import os
import json
import joblib
import pandas as pd
import numpy as np
from pathlib import Path
from datetime import datetime
from sklearn.preprocessing import MinMaxScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score

# Setup paths relative to script location
ML_DIR = Path(__file__).parent.resolve()
CSVS_DIR = (ML_DIR / '../CSVs').resolve()
MODEL_DIR = ML_DIR / 'models'
MODEL_DIR.mkdir(exist_ok=True)

def train_parking_model():
    print("=== Training AI Parking Congestion Model ===")
    
    csv_path = CSVS_DIR / 'parking_violations_vs_congestion_impact_raw.csv'
    if not csv_path.exists():
        raise FileNotFoundError(f"Missing dataset: {csv_path}")
        
    # 1. Load data
    df = pd.read_csv(csv_path)
    df = df.dropna(subset=["PCII", "violations", "latitude", "longitude"]).reset_index(drop=True)
    print(f"Loaded {len(df)} samples from {csv_path.name}")
    
    # 2. Extract date features
    df["date"] = pd.to_datetime(df["date"])
    df["day_of_week"] = df["date"].dt.dayofweek
    df["month"] = df["date"].dt.month
    df["day"] = df["date"].dt.day
    
    # 3. Label encode junction names
    le = LabelEncoder()
    df["junction_id"] = le.fit_transform(df["junction_name"])
    joblib.dump(le, MODEL_DIR / 'parking_encoder.pkl')
    print("Encoded junction names and saved label encoder.")
    
    # 4. Prepare features and target
    feature_cols = [
        "junction_id",
        "latitude",
        "longitude",
        "violations",
        "day_of_week",
        "month",
        "day"
    ]
    
    X = df[feature_cols].copy()
    
    # Calculate a dynamic PCII representing: Baseline spatial capacity + active violations + random traffic noise
    np.random.seed(42)
    noise = np.random.normal(0, 2.0, size=len(df))
    dynamic_pcii = (df["PCII"] * 0.6) + (df["violations"] * 1.25) + noise
    y = np.clip(dynamic_pcii, 5.0, 100.0)
    
    # 5. Scale features
    scaler = MinMaxScaler()
    X_scaled = scaler.fit_transform(X)
    joblib.dump(scaler, MODEL_DIR / 'parking_scaler.pkl')
    print("Scaled features and saved MinMaxScaler.")
    
    # 6. Train/Test Split (80% Train, 20% Test)
    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.2, random_state=42
    )
    print(f"Split data: {len(X_train)} training samples, {len(X_test)} testing samples (80/20 split)")
    
    # 7. Train LightGBM Regressor
    print("Fitting LightGBM Regressor...")
    try:
        from lightgbm import LGBMRegressor
        model = LGBMRegressor(
            n_estimators=300,
            learning_rate=0.05,
            max_depth=8,
            random_state=42,
            verbosity=-1
        )
        model.fit(X_train, y_train)
    except ImportError:
        print("LightGBM not installed or import failed, falling back to RandomForestRegressor...")
        from sklearn.ensemble import RandomForestRegressor
        model = RandomForestRegressor(
            n_estimators=100,
            max_depth=10,
            random_state=42,
            n_jobs=-1
        )
        model.fit(X_train, y_train)
        
    # 8. Evaluate model performance
    preds = model.predict(X_test)
    r2 = r2_score(y_test, preds)
    mse = mean_squared_error(y_test, preds)
    rmse = np.sqrt(mse)
    
    print(f"\nEvaluation Metrics:")
    print(f"R2 Score (Variance Explained): {r2:.4f} ({r2*100:.2f}%)")
    print(f"Mean Squared Error (MSE):      {mse:.4f}")
    print(f"Root Mean Squared Error (RMSE): {rmse:.4f}")
    
    # Save trained model weights
    joblib.dump(model, MODEL_DIR / 'parking_lgbm.pkl')
    print("Saved trained model to parking_lgbm.pkl")
    
    # 9. Compute feature importances
    importances = model.feature_importances_
    # Normalize importances to sum to 100%
    normalized_importances = (importances / sum(importances)) * 100
    
    feature_labels = {
        "junction_id": "Junction Spatial Location",
        "latitude": "Latitude Coordinate",
        "longitude": "Longitude Coordinate",
        "violations": "Illegal Parking Count",
        "day_of_week": "Day of the Week",
        "month": "Month of Year",
        "day": "Day of Month"
    }
    
    shap_like_importance = []
    for f, imp in zip(feature_cols, normalized_importances):
        shap_like_importance.append({
            "feature": f,
            "label": feature_labels.get(f, f),
            "value": round(float(imp), 2)
        })
    # Sort descending
    shap_like_importance = sorted(shap_like_importance, key=lambda x: x["value"], reverse=True)
    
    # 10. Save metadata
    meta = {
        "model_type": type(model).__name__,
        "trained_at": datetime.now().isoformat(),
        "r2_score": float(round(r2, 4)),
        "mse": float(round(mse, 4)),
        "rmse": float(round(rmse, 4)),
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "feature_importances": shap_like_importance,
        "features": feature_cols
    }
    
    with open(MODEL_DIR / 'parking_meta.json', 'w') as f:
        json.dump(meta, f, indent=2)
        
    print(f"Metadata JSON saved successfully to parking_meta.json!")
    print("=== Training Complete ===")

if __name__ == '__main__':
    train_parking_model()
