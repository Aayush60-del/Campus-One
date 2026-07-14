const baseUrl = process.env.SMOKE_BASE_URL ?? 'http://localhost:5000';
const endpoints = ['/api/v1/health/liveness', '/api/v1/health/readiness', '/api/v1/health'];

for (const endpoint of endpoints) {
  const url = `${baseUrl}${endpoint}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Smoke test failed for ${url}: ${response.status}`);
  }
  const body = await response.json();
  if (body.success !== true) {
    throw new Error(`Smoke test failed for ${url}: expected success=true`);
  }
  console.log(`OK ${url}`);
}
