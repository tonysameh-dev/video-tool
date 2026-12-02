import fs from 'fs';
import path from 'path';
import {spawnSync} from 'child_process';
import {fileURLToPath} from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const VENV = path.join(ROOT, '.venv');
const VENV_PY = isWin ? path.join(VENV, 'Scripts', 'python.exe') : path.join(VENV, 'bin', 'python');
const REQ = path.join(ROOT, 'requirements.txt');

const run = (cmd, args) => spawnSync(cmd, args, {cwd: ROOT, stdio: 'inherit', windowsHide: true});

const works = (cmd, args) => {
  const r = spawnSync(cmd, [...args, '--version'], {encoding: 'utf8', windowsHide: true});
  return r.status === 0 && /Python 3\.(\d+)/.test(`${r.stdout}${r.stderr}`) && Number(RegExp.$1) >= 9;
};

const findPython = () => {
  const candidates = isWin
    ? [['py', ['-3']], ['python', []], ['python3', []]]
    : [['python3', []], ['python', []]];
  return candidates.find(([cmd, args]) => works(cmd, args));
};

const fail = (msg) => {
  console.log(`\n${msg}\n`);
  process.exit(0);
};

if (!fs.existsSync(VENV_PY)) {
  const found = findPython();
  if (!found) {
    fail('Python 3.9+ غير مثبت. ثبّته من https://www.python.org/downloads (فعّل Add to PATH) ثم أعد تشغيل: npm install');
  }
  console.log('إنشاء البيئة البرمجية...');
  const [cmd, args] = found;
  const created = run(cmd, [...args, '-m', 'venv', VENV]);
  if (created.status !== 0) fail('تعذر إنشاء البيئة البرمجية. تأكد من تثبيت Python بشكل صحيح ثم أعد تشغيل: npm install');
}

console.log('تثبيت مكتبات Python...');
const installed = run(VENV_PY, ['-m', 'pip', 'install', '--disable-pip-version-check', '-r', REQ]);
if (installed.status !== 0) fail('تعذر تثبيت مكتبات Python. تأكد من الاتصال بالإنترنت ثم أعد تشغيل: npm install');

console.log('تم تجهيز الأداة. شغّلها بالأمر: npm start');
