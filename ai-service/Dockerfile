# Use an official Python runtime as a parent image
# python:3.11-slim-bookworm uses Debian 12 (Bookworm) which comes with SQLite 3.40+,
# automatically satisfying ChromaDB's requirement of SQLite >= 3.35.0.
FROM python:3.11-slim-bookworm

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Set the working directory
WORKDIR /app

# Install system build dependencies (required for compiling hnswlib if no pre-built wheel is found)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements file first to leverage Docker layer caching
COPY requirements.txt .

# Install Python dependencies
# Tip: If deploying to Render free tier and using HUGGINGFACE_API_KEY, 
# you can comment out 'sentence-transformers' in requirements.txt to speed up builds 
# and keep the image size small by avoiding PyTorch installation.
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the application code
COPY . .

# Expose the port FastAPI runs on
EXPOSE 8000

# Start FastAPI server via uvicorn
# Uses the PORT environment variable if set (Render injects this), defaults to 8000
CMD ["sh", "-c", "uvicorn api:app --host 0.0.0.0 --port ${PORT:-8000}"]
