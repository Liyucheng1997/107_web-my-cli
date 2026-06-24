/* =====================================================================
 * terminal.js —— CLI 的"界面"
 *
 * shell.js 负责"想"（解析命令、算结果），
 * terminal.js 负责"看和摸"：把输出画到屏幕上、处理键盘、记历史。
 * ===================================================================== */

const outputEl = document.getElementById('output');
const inputEl = document.getElementById('cmdline');
const promptEl = document.getElementById('prompt');

// 命令历史，用于 ↑ / ↓ 翻看之前敲过的命令
const history = [];
let historyIndex = -1; // 当前翻到第几条，-1 表示在最新的输入行

/* ---------- 往输出区追加内容 ---------- */

// 追加一行文本。className 控制颜色（见 style.css）
function printLine(text, className = '') {
  const div = document.createElement('div');
  div.className = 'line ' + className;
  div.textContent = text;
  outputEl.appendChild(div);
  scrollToBottom();
}

// 把当前提示符 + 用户敲的命令"回显"出来，模拟真实终端
function echoCommand(prompt, cmd) {
  printLine(`${prompt} ${cmd}`, 'cmd-echo');
}

function scrollToBottom() {
  outputEl.scrollTop = outputEl.scrollHeight;
}

function refreshPrompt() {
  promptEl.textContent = window.MyCLI.getPrompt();
}

/* ---------- 执行一条命令 ---------- */
function handleCommand(raw) {
  const prompt = window.MyCLI.getPrompt();
  echoCommand(prompt, raw);

  if (raw.trim() !== '') {
    history.push(raw);
  }
  historyIndex = -1;

  const result = window.MyCLI.runCommand(raw);

  // clear 命令返回特殊信号，清空屏幕
  if (result && result.__clear) {
    outputEl.innerHTML = '';
    refreshPrompt();
    return;
  }

  if (result !== '') {
    // 以"错误:"开头的输出标红
    const isErr = typeof result === 'string' && result.startsWith('错误:');
    printLine(result, isErr ? 'err' : '');
  }

  refreshPrompt(); // cd 之后提示符路径会变，所以每次都刷新
}

/* ---------- 键盘事件 ---------- */
inputEl.addEventListener('keydown', (e) => {
  // 回车：执行命令
  if (e.key === 'Enter') {
    e.preventDefault();
    const raw = inputEl.value;
    inputEl.value = '';
    handleCommand(raw);
    return;
  }

  // ↑：翻到更早的历史命令
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (history.length === 0) return;
    if (historyIndex === -1) historyIndex = history.length - 1;
    else if (historyIndex > 0) historyIndex--;
    inputEl.value = history[historyIndex];
    moveCursorToEnd();
    return;
  }

  // ↓：翻回更新的历史命令
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (historyIndex === -1) return;
    if (historyIndex < history.length - 1) {
      historyIndex++;
      inputEl.value = history[historyIndex];
    } else {
      historyIndex = -1;
      inputEl.value = '';
    }
    moveCursorToEnd();
    return;
  }

  // Tab：补全命令名（只对第一个词做补全）
  if (e.key === 'Tab') {
    e.preventDefault();
    const value = inputEl.value;
    // 只在还没输入空格（即还在敲命令名）时补全
    if (!value.includes(' ')) {
      const matches = window.MyCLI
        .commandNames()
        .filter((n) => n.startsWith(value));
      if (matches.length === 1) {
        inputEl.value = matches[0] + ' ';
      } else if (matches.length > 1) {
        printLine(matches.join('  '), 'muted');
      }
    }
    return;
  }

  // Ctrl+L：清屏（和很多真实终端一致）
  if (e.key === 'l' && e.ctrlKey) {
    e.preventDefault();
    outputEl.innerHTML = '';
    return;
  }
});

// 点终端任意位置都把焦点拉回输入框
document.getElementById('terminal').addEventListener('click', () => {
  inputEl.focus();
});

function moveCursorToEnd() {
  // 等浏览器更新完 value 再移动光标
  setTimeout(() => {
    inputEl.selectionStart = inputEl.selectionEnd = inputEl.value.length;
  }, 0);
}

/* ---------- 启动欢迎信息 ---------- */
function boot() {
  printLine('MyCLI v1.0 — 网页版命令行', 'accent');
  printLine('一个跑在浏览器里的迷你 shell，带虚拟文件系统。', 'muted');
  printLine('输入 help 看看能做什么。', 'muted');
  printLine('');
  refreshPrompt();
  inputEl.focus();
}

boot();
