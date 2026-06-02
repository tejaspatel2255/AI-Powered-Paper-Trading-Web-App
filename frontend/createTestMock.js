import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the interceptor file
const content = fs.readFileSync(path.join(__dirname, 'src', 'apiMockInterceptor.js'), 'utf-8');

// Mock browser environment
global.window = { location: { origin: 'http://localhost:5173' } };
global.console = { ...console, error: console.error };

// We need to bypass the fetch override since we want to extract handleMockRoute.
// Let's just create a modified version of it that exports handleMockRoute.
let modifiedContent = content.replace('window.fetch = async function', 'const fetchMock = async function');
modifiedContent += '\nexport { handleMockRoute };\n';

fs.writeFileSync(path.join(__dirname, 'testMock.js'), modifiedContent);
