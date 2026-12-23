const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const DEFAULT_JAR = path.resolve(
  __dirname, '..', '..', 'backend', 'target', 'stickydesk-backend-0.1.0-SNAPSHOT.jar'
);

function javaExecutable(resourcesPath) {
  if (resourcesPath) {
    return path.join(resourcesPath, 'runtime', 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
  }
  if (!process.env.JAVA_HOME) return 'java';
  return path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
}

// Electron owns this process for the entire lifetime of the desktop app.
function createBackend({
  userDataPath, resourcesPath,
  jarPath = process.env.STICKYDESK_JAR || (resourcesPath
    ? path.join(resourcesPath, 'backend', 'stickydesk-backend-0.1.0-SNAPSHOT.jar')
    : DEFAULT_JAR),
  javaCommand = javaExecutable(resourcesPath), onExit
} = {}) {
  let child = null;
  let stopping = false;
  let ready = false;

  async function stop() {
    stopping = true;
    const processToStop = child;
    if (!processToStop || !processToStop.pid ||
        processToStop.exitCode !== null || processToStop.signalCode !== null) return;

    await new Promise((resolve) => {
      let forceTimer;
      let fallbackTimer;
      const finish = () => {
        clearTimeout(forceTimer);
        clearTimeout(fallbackTimer);
        resolve();
      };
      processToStop.once('exit', finish);
      forceTimer = setTimeout(() => {
        processToStop.kill('SIGKILL');
        fallbackTimer = setTimeout(finish, 2000);
      }, 5000);
      processToStop.kill();
    });
  }

  async function start() {
    if (child || stopping) throw new Error('Backend sudah dimulai atau sedang dihentikan.');
    if (!userDataPath) throw new Error('Lokasi data StickyDesk belum tersedia.');
    if (!fs.existsSync(jarPath)) {
      throw new Error('JAR backend belum ada. Jalankan mvn -B -f src/backend/pom.xml clean verify dari root proyek.');
    }
    fs.mkdirSync(userDataPath, { recursive: true });
    const logPath = path.join(userDataPath, 'backend.log');
    const log = fs.createWriteStream(logPath, { flags: 'a' });
    log.on('error', (error) => console.error('Log backend gagal ditulis:', error.message));
    log.write('\n--- StickyDesk backend start ' + new Date().toISOString() + ' ---\n');

    child = spawn(javaCommand, ['-jar', jarPath, '--server.port=0'], {
      env: { ...process.env, STICKYDESK_DB: path.join(userDataPath, 'stickydesk.db') },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const running = child;
    running.stderr.on('data', (chunk) => log.write(chunk));
    const lines = readline.createInterface({ input: running.stdout });
    lines.on('line', (line) => log.write(line + '\n'));
    running.once('close', () => log.end());

    try {
      const port = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Backend belum siap setelah 60 detik.')), 60000);
        lines.on('line', (line) => {
          const match = /^STICKYDESK_READY:(\d+)$/.exec(line.trim());
          if (match) {
            clearTimeout(timer);
            resolve(Number(match[1]));
          }
        });
        running.once('error', (error) => {
          clearTimeout(timer);
          reject(new Error('Java tidak bisa dijalankan: ' + error.message));
        });
        running.once('exit', (code, signal) => {
          clearTimeout(timer);
          reject(new Error('Backend berhenti sebelum siap (' + (code ?? signal) + ').'));
        });
      });
      const baseUrl = 'http://127.0.0.1:' + port;
      const response = await fetch(baseUrl + '/api/notes', { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error('Backend belum siap, HTTP ' + response.status + '.');
      if (stopping || running.exitCode !== null || running.signalCode !== null) {
        throw new Error('Backend sudah berhenti.');
      }
      ready = true;
      return baseUrl;
    } catch (error) {
      await stop();
      throw new Error(error.message + '\nLog: ' + logPath);
    } finally {
      running.once('exit', () => {
        if (ready && !stopping && typeof onExit === 'function') onExit(logPath);
      });
    }
  }

  return { start, stop };
}

module.exports = { createBackend };
