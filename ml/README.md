# ParkWise AI — Machine Learning Forecasting Service

This is the machine learning prediction microservice for the ParkWise AI Smart City Command Center. It uses LightGBM models to predict junction parking congestion risks and daily violations time-series forecasting.

## Setup Instructions

### 1. Prerequisites
Ensure you have Python 3.10+ installed.

### 2. Install Dependencies
Create a virtual environment (optional but recommended) and install dependencies:
```bash
python -m venv venv
# Windows PowerShell
.\venv\Scripts\Activate.ps1
# Windows CMD
.\venv\Scripts\activate.bat
# Linux/macOS
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Train the Models
Train the LightGBM Classifier on historical daily features:
```bash
python train.py
```
This will fit the classifier, scale features, and generate versioned serializations under `ml/models/`:
- `lgbm_risk.pkl` (fitted LightGBM classifier)
- `scaler.pkl` (MinMaxScaler state)
- `label_encoder.pkl` (LabelEncoder for junction names)
- `model_meta.json` (metadata containing model version, accuracy, training timestamp)

### 4. Run the API Service
Run the FastAPI prediction server using Uvicorn:
```bash
uvicorn api.main:app --reload --port 8000
```
The ML service will start running at `http://localhost:8000`.

## API Endpoints

- `GET /health`: Health status.
- `GET /model/info`: Details of the active LightGBM model configuration.
- `POST /predict/risk`: Predict risk classes (0 to 3) for current feature vectors.
- `POST /predict/temporal`: Perform 7-day regression and seasonality forecast for junction violations and PCII index.
- `GET /predict/all`: Fetch predicted future risk hotspot lists.
