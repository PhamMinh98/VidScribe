FROM node:18-alpine

WORKDIR /app

# Install build dependencies for sqlite3 rebuild if needed
RUN apk add --no-cache python3 make g++ ffmpeg

COPY package.json package-lock.json* ./

RUN npm install

COPY . .

EXPOSE 3000

CMD ["node", "src/app.js"]
