"""
ParkWise AI — LightGBM Risk Classifier Training Script
Run: python train.py
Outputs: models/lgbm_risk.pkl, models/scaler.pkl, models/label_encoder.pkl, models/model_meta.json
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
from sklearn.metrics import accuracy_score, classification_report

# Setup paths relative to script location
ML_DIR = Path(__file__).parent.resolve()
CSVS_DIR = (ML_DIR / '../CSVs').resolve()
MODEL_DIR = ML_DIR / 'models'
MODEL_DIR.mkdir(exist_ok=True)

def load_data():
    """Load daily_features.csv and traffic_intelligence.csv to merge PCII"""
    daily_csv = CSVS_DIR / 'daily_features.csv'
    intel_csv = CSVS_DIR / 'traffic_intelligence.csv'
    
    if not daily_csv.exists():
        raise FileNotFoundError(f"Missing training data: {daily_csv}")
    if not intel_csv.exists():
        raise FileNotFoundError(f"Missing junction details: {intel_csv}")
        
    df_daily = pd.read_csv(daily_csv)
    df_intel = pd.read_csv(intel_csv)
    
    print(f"Loaded {len(df_daily)} rows from daily_features.csv")
    return df_daily, df_intel

def engineer_features(df_daily, df_intel):
    """Replicate notebook feature engineering"""
    df = df_daily[df_daily["junction_name"] != "No Junction"].copy()
    
    # 1. Extract date features
    df["date"] = pd.to_datetime(df["date"])
    df["day_of_week"] = df["date"].dt.dayofweek
    df["month"] = df["date"].dt.month
    df["week_of_year"] = df["date"].dt.isocalendar().week.astype(int)
    
    # Sort for rolling computations
    df = df.sort_values(["junction_name", "date"]).reset_index(drop=True)
    
    # 2. Compute lag features
    df["lag_1"] = df.groupby("junction_name")["violations"].shift(1)
    df["lag_3"] = df.groupby("junction_name")["violations"].shift(3)
    df["lag_7"] = df.groupby("junction_name")["violations"].shift(7)
    df["lag_14"] = df.groupby("junction_name")["violations"].shift(14)
    
    # 3. Compute rolling stats
    df["rolling_mean_7"] = df.groupby("junction_name")["violations"].transform(lambda x: x.rolling(7).mean())
    df["rolling_mean_14"] = df.groupby("junction_name")["violations"].transform(lambda x: x.rolling(14).mean())
    df["rolling_std_7"] = df.groupby("junction_name")["violations"].transform(lambda x: x.rolling(7).std())
    
    # 4. Compute trend and target (next day violations)
    df["trend_7"] = df["violations"] - df["rolling_mean_7"]
    df["target"] = df.groupby("junction_name")["violations"].shift(-1)
    
    # 5. Merge PCII
    df_pcii = df_intel[["junction_name", "PCII"]].drop_duplicates()
    df = df.merge(df_pcii, on="junction_name", how="left")
    df["PCII"] = df["PCII"].fillna(df["PCII"].mean()) # fallback
    
    # 6. Encode junction names
    le = LabelEncoder()
    df["junction_id"] = le.fit_transform(df["junction_name"])
    joblib.dump(le, MODEL_DIR / 'label_encoder.pkl')
    
    # Drop rows with NaNs caused by lags / rollings / targets before pd.cut
    df = df.dropna(subset=[
        "lag_1", "lag_3", "lag_7", "lag_14",
        "rolling_mean_7", "rolling_mean_14", "rolling_std_7",
        "trend_7", "target"
    ]).reset_index(drop=True)
    
    # 7. Discretize target to risk classes: 0=Low, 1=Medium, 2=High, 3=Critical
    df["risk_class"] = pd.cut(
        df["target"],
        bins=[-1, 5, 15, 30, 100000],
        labels=[0, 1, 2, 3]
    ).astype(int)
    
    df = df.dropna().reset_index(drop=True)
    
    feature_cols = [
        "junction_id",
        "PCII",
        "lag_1",
        "lag_3",
        "lag_7",
        "lag_14",
        "rolling_mean_7",
        "rolling_mean_14",
        "rolling_std_7",
        "trend_7",
        "day_of_week",
        "month",
        "week_of_year"
    ]
    
    return df, feature_cols, "risk_class"

def train():
    print("=== Training ParkWise AI Classifier ===")
    df_daily, df_intel = load_data()
    df, feature_cols, target_col = engineer_features(df_daily, df_intel)
    
    X = df[feature_cols]
    y = df[target_col]
    
    # Scale features
    scaler = MinMaxScaler()
    X_scaled = scaler.fit_transform(X)
    joblib.dump(scaler, MODEL_DIR / 'scaler.pkl')
    
    # Train/Test Split
    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.2, random_state=42, stratify=y
    )
    
    # Train LightGBM Classifier
    print("Fitting LightGBM model...")
    from lightgbm import LGBMClassifier
    model = LGBMClassifier(
        n_estimators=400,
        learning_rate=0.05,
        class_weight='balanced',
        random_state=42,
        verbosity=-1
    )
    model.fit(X_train, y_train)
    
    # Evaluate
    preds = model.predict(X_test)
    accuracy = accuracy_score(y_test, preds)
    print(f"\nModel Accuracy: {accuracy:.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, preds))
    
    # Save model
    joblib.dump(model, MODEL_DIR / 'lgbm_risk.pkl')
    
    # Save meta information
    meta = {
        'version': '1.0',
        'trained_at': datetime.now().isoformat(),
        'accuracy': float(round(accuracy, 4)),
        'features': feature_cols,
        'n_junctions': int(df['junction_id'].nunique()),
        'n_samples': len(df)
    }
    with open(MODEL_DIR / 'model_meta.json', 'w') as f:
        json.dump(meta, f, indent=2)
        
    print(f"\nModel training complete! Artifacts saved to: {MODEL_DIR}")

if __name__ == '__main__':
    train()
