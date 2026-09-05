# Makefile for RazorShield AI Platform

.PHONY: help install train seed test backend frontend docker-up docker-down

help:
	@echo "RazorShield AI - Automation Commands"
	@echo "  make install     : Install backend and frontend dependencies"
	@echo "  make train       : Run 55k synthetic data generation & train XGBoost model"
	@echo "  make seed        : Seed database with customers, devices & showcase transactions"
	@echo "  make test        : Run full backend and ML pytest suite"
	@echo "  make backend     : Start FastAPI dev server on port 8000"
	@echo "  make frontend    : Start React Vite frontend on port 5173"
	@echo "  make docker-up   : Spin up Postgres, Backend, and Frontend via Docker Compose"
	@echo "  make docker-down : Tear down Docker Compose containers"

install:
	pip install -r backend/requirements.txt
	cd frontend && npm install

train:
	python ml/train.py

seed:
	python backend/app/db/seed.py

test:
	pytest backend/tests/ -v

backend:
	uvicorn backend.app.main:app --reload --port 8000

frontend:
	cd frontend && npm run dev

docker-up:
	docker-compose up --build -d

docker-down:
	docker-compose down
