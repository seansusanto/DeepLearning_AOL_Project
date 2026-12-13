FROM python:3.11-slim
WORKDIR /app

# library sistem yang dibutuhkan OpenCV (dependensi ultralytics)
RUN apt-get update && apt-get install -y libgl1 libglib2.0-0

# PyTorch versi CPU supaya image tidak terlalu besar
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend backend
COPY models models
CMD ["uvicorn", "backend.app:app", "--host", "0.0.0.0", "--port", "8000"]
