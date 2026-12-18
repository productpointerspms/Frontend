import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE || 'https://api.productpointers.com',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

export default api;
