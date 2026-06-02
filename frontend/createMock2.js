import fs from 'fs';
const content = fs.readFileSync('testMock.js', 'utf-8');
let noImport = content.replace(/import \{ supabase \}.*/, 'const supabase = { auth: { getSession: async () => ({ data: { session: { user: { id: "user123" } } } }) }, table: () => ({ select: () => ({ eq: () => ({ order: () => Promise.resolve({ data: [] }), eq: () => Promise.resolve({ data: [] }) }), order: () => Promise.resolve({ data: [] }) }), update: () => ({ eq: () => Promise.resolve() }), delete: () => ({ eq: () => ({ eq: () => Promise.resolve() }) }), upsert: () => Promise.resolve() }) };');
noImport = noImport.replace(/import \{ API_BASE_URL \}.*/, 'const API_BASE_URL = "http://localhost:8000";');
fs.writeFileSync('testMock2.js', noImport);
