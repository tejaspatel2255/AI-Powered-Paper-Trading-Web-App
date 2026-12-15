import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 50,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<1000'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';

export default function () {
  const headers = AUTH_TOKEN ? { Authorization: `Bearer ${AUTH_TOKEN}` } : {};

  const pRes = http.get(`${BASE_URL}/api/portfolio`, { headers });
  check(pRes, { 'portfolio status 200': (r) => r.status === 200 });

  const sRes = http.get(`${BASE_URL}/api/screener`, { headers });
  check(sRes, { 'screener status 200': (r) => r.status === 200 });

  const lRes = http.get(`${BASE_URL}/api/leaderboard?limit=50&offset=0`);
  check(lRes, { 'leaderboard status 200': (r) => r.status === 200 });

  sleep(0.5);
}
