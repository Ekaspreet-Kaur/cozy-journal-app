const { spawn } = require('child_process');
const path = require('path');

console.log('🌸 Starting Cozy Vintage Journal Microservices...');

const services = [
  {
    name: 'Auth Service',
    emoji: '🔐🌸',
    script: 'auth-service.js',
    port: 5001
  },
  {
    name: 'Journal Service',
    emoji: '📖🌸',
    script: 'journal-service.js',
    port: 5002
  },
  {
    name: 'Gateway Proxy',
    emoji: '✨🌸',
    script: 'server.js',
    port: 5000
  }
];

const processes = [];

// Helper to start a service
function startService(service) {
  const scriptPath = path.join(__dirname, service.script);
  
  // Spawn the node process without shell: true to avoid space splitting issues on Windows
  const proc = spawn('node', [scriptPath], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false
  });

  processes.push({ name: service.name, proc });

  // Handle standard output logs
  proc.stdout.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line) {
        console.log(`${service.emoji} [${service.name}] ${line}`);
      }
    });
  });

  // Handle error output logs
  proc.stderr.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line) {
        console.error(`🚨 [${service.name} ERROR] ${line}`);
      }
    });
  });

  // Handle process closing
  proc.on('close', (code) => {
    console.log(`🌸 [${service.name}] has stopped (Exit code: ${code})`);
    // If one service exits, terminate the rest to prevent orphan ports
    cleanup();
  });
}

// Helper to kill all running services
function cleanup() {
  console.log('\n🌸 Gently locking up all services, please wait...');
  processes.forEach(({ name, proc }) => {
    if (!proc.killed) {
      console.log(`🌸 Stopping ${name}...`);
      proc.kill();
    }
  });
  process.exit(0);
}

// Capture process interruption (Ctrl+C)
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

// Boot all services!
services.forEach(startService);