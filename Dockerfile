# --- Stage 1: Build the React Client ---
FROM node:20-alpine AS frontend-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install --legacy-peer-deps
COPY client/ ./
RUN npm run build

# --- Stage 2: Setup the Node.js Server ---
FROM node:20-alpine
# We set the WORKDIR to /app so paths are consistent
WORKDIR /app
# Copy server files into /app/server
COPY server/package*.json ./server/
RUN cd server && npm install --omit=dev --legacy-peer-deps
COPY server/ ./server/

# --- Stage 3: Merge ---
# This places the built frontend at /app/client/dist
COPY --from=frontend-builder /app/client/dist ./client/dist

# Environment variables
ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

# START COMMAND: We run it from the root /app 
# This ensures it finds ./server/src/index.js correctly
CMD ["node", "server/src/index.js"]