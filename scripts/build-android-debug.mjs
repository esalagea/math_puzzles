import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = resolve(root, 'android');
const cli = resolve(root, 'node_modules', '@capacitor', 'cli', 'bin', 'capacitor');

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? root,
    stdio: 'inherit',
    shell: options.shell ?? false,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(androidDir)) {
  console.error('Android project not found. Install dependencies, then run: npx cap add android');
  process.exit(1);
}
if (!existsSync(cli)) {
  console.error('Capacitor CLI not found. Run: npm install');
  process.exit(1);
}

// Always copy the latest web app and puzzle data before Gradle packages the APK.
run(process.execPath, [cli, 'sync', 'android']);

const windows = process.platform === 'win32';
const wrapper = windows ? 'gradlew.bat' : './gradlew';
run(wrapper, ['assembleDebug'], { cwd: androidDir, shell: windows });

console.log('\nDebug APK created at: android/app/build/outputs/apk/debug/app-debug.apk');
