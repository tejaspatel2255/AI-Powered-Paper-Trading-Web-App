import './setupWindow.js';
import { handleMockRoute } from './testMock2.js';

async function run() {
  const routes = [
    '/api/heatmap',
    '/api/compare?tickers=RELIANCE,TCS',
    '/api/earnings'
  ];
  for (const r of routes) {
    try {
      const res = await handleMockRoute('http://localhost:8000' + r, { method: 'GET' });
      if (res) {
        const data = await res.json();
        console.log(`Success ${r}! Keys/Length:`, Array.isArray(data) ? data.length : Object.keys(data));
      } else {
        console.log(`No response returned for ${r}`);
      }
    } catch (err) {
      console.error(`Caught error on ${r}:`, err);
    }
  }
}

run();
