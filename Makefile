# Makefile for PMS (Productivity Management System) Docker Images

DOCKER_USER = supermario64bit
BACKEND_IMAGE = pms-backend
FRONTEND_IMAGE = pms-frontend
TAG = latest

.PHONY: all build tag push clean build-backend build-frontend tag-backend tag-frontend push-backend push-frontend

# Run all steps: build, tag, and push to Docker Hub
all: build tag push

# 1. Build Docker Images Locally
build: build-backend build-frontend

build-backend:
	docker build -t $(BACKEND_IMAGE):$(TAG) ./backend

build-frontend:
	docker build -t $(FRONTEND_IMAGE):$(TAG) ./frontend

# 2. Tag Images for Docker Hub
tag: tag-backend tag-frontend

tag-backend:
	docker tag $(BACKEND_IMAGE):$(TAG) $(DOCKER_USER)/$(BACKEND_IMAGE):$(TAG)

tag-frontend:
	docker tag $(FRONTEND_IMAGE):$(TAG) $(DOCKER_USER)/$(FRONTEND_IMAGE):$(TAG)

# 3. Push Tagged Images to Docker Hub
push: push-backend push-frontend

push-backend:
	docker push $(DOCKER_USER)/$(BACKEND_IMAGE):$(TAG)

push-frontend:
	docker push $(DOCKER_USER)/$(FRONTEND_IMAGE):$(TAG)

# 4. Clean local images
clean:
	docker rmi $(BACKEND_IMAGE):$(TAG) || true
	docker rmi $(FRONTEND_IMAGE):$(TAG) || true
	docker rmi $(DOCKER_USER)/$(BACKEND_IMAGE):$(TAG) || true
	docker rmi $(DOCKER_USER)/$(FRONTEND_IMAGE):$(TAG) || true
