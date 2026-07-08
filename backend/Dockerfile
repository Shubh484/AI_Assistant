FROM node:22-alpine

WORKDIR /app

# Copy AI package first so we can build and link it
COPY ai/package*.json ./ai/
RUN cd ai && npm install
COPY ai/ ./ai/
RUN cd ai && npm run build

# Copy backend package
COPY backend/package*.json ./backend/
RUN cd backend && npm install

# Copy backend source code
COPY backend/ ./backend/
RUN cd backend && npm run build

# Run from the backend directory
WORKDIR /app/backend
EXPOSE 5000
CMD ["npm", "start"]
