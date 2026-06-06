FROM node:20-alpine

WORKDIR /app

# Copy package configurations
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy backend source code
COPY . .

# Expose port for the Express API
EXPOSE 5001

# Command to launch the server
CMD ["node", "server.js"]
