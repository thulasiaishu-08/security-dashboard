// Generates a JSON file of sample audit log records for exercising the bulk upload endpoint
// and the dashboard's filter/search/sort/pagination without needing a real log source.
// Usage: node scripts/generateSampleLogs.js [count] [outputPath]
const fs = require('fs');
const path = require('path');

const ACTORS = [
  'priya.nair@company.com', 'arun.kumar@company.com', 'meera.iyer@company.com',
  'rahul.singh@company.com', 'divya.menon@company.com', 'karthik.raja@company.com',
  'sara.jones@company.com', 'wei.chen@company.com', 'ana.silva@company.com', 'omar.hassan@company.com',
];
const ROLES = ['admin', 'editor', 'viewer', 'auditor'];
const ACTIONS = [
  'DELETE_USER', 'CREATE_USER', 'UPDATE_USER', 'LOGIN_SUCCESS', 'LOGIN_FAILED',
  'UPDATE_SETTINGS', 'DELETE_FILE', 'DOWNLOAD_FILE', 'GRANT_PERMISSION', 'REVOKE_PERMISSION',
];
const RESOURCE_TYPES = ['USER', 'FILE', 'SETTINGS', 'PERMISSION', 'SESSION'];
const REGIONS = ['ap-south-1', 'us-east-1', 'eu-west-1', 'ap-southeast-2', 'us-west-2'];
const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const STATUSES = ['Resolved', 'Unresolved', 'Investigating'];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomIp() {
  return `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
}

function randomTimestamp(daysBack = 90) {
  const now = Date.now();
  const offsetMs = Math.floor(Math.random() * daysBack * 24 * 60 * 60 * 1000);
  return new Date(now - offsetMs).toISOString();
}

function generateRecord(i) {
  const resourceType = pick(RESOURCE_TYPES);
  return {
    actor: pick(ACTORS),
    role: pick(ROLES),
    action: pick(ACTIONS),
    resource: `/api/${resourceType.toLowerCase()}s/${1000 + (i % 5000)}`,
    resourceType,
    ipAddress: randomIp(),
    region: pick(REGIONS),
    severity: pick(SEVERITIES),
    status: pick(STATUSES),
    timestamp: randomTimestamp(),
  };
}

function main() {
  const count = parseInt(process.argv[2], 10) || 10000;
  const outputPath = process.argv[3] || path.join(__dirname, 'sample-logs.json');

  const logs = Array.from({ length: count }, (_, i) => generateRecord(i));
  fs.writeFileSync(outputPath, JSON.stringify({ logs }, null, 2));
  console.log(`Wrote ${count} sample log records to ${outputPath}`);
}

main();
