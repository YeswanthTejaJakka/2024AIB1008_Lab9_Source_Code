FROM node:18

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# React's default port
EXPOSE 3000

CMD ["npm", "start"]