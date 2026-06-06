# Build stage
FROM node:20-alpine AS build

WORKDIR /app

# Copy package configurations
COPY package*.json ./

# Install development & build dependencies
RUN npm ci

# Copy frontend source code
COPY . .

# Compile application into static production assets
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled production assets from build stage to Nginx directory
COPY --from=build /app/dist /usr/share/nginx/html

# Expose port 80 to access the application
EXPOSE 80

# Command to run Nginx
CMD ["nginx", "-g", "daemon off;"]
