import './setupWindow.js';
import { handleMockRoute } from './testMock2.js';

async function run() {
  const routes = [
    '/api/watchlist'
  ];
  for (const r of routes) {
    try {
      const res = await handleMockRoute('http://localhost:8000' + r, { method: 'GET' });
      if (res) {
        const text = await res.text();
        console.log(`Success ${r}! Status: ${res.status}, Response:`, text);
      } else {
        console.log(`No response returned for ${r}`);
      }
    } catch (err) {
      console.error(`Caught error on ${r}:`, err);
    }
  }
}

run();
