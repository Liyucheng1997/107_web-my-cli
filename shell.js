/* =====================================================================
 * shell.js —— CLI 的"大脑"
 *
 * 一个真正的命令行做的事，本质就三步：
 *   1. 把用户输入的字符串拆成 "命令 + 参数"（解析）
 *   2. 找到对应的命令函数（分发 / dispatch）
 *   3. 执行命令，返回输出
 *
 * 这里我们用一个内存里的"虚拟文件系统"来演示 ls/cd/cat 这些命令，
 * 不会动你电脑上真实的文件，安全且适合学习。
 * ===================================================================== */

/* ---------------------------------------------------------------------
 * 1. 虚拟文件系统
 *
 * 用嵌套对象表示目录树：
 *   - 文件夹 = { type: 'dir', children: {...} }
 *   - 文件   = { type: 'file', content: '...' }
 * ------------------------------------------------------------------- */
const fs = {
  type: 'dir',
  children: {
    home: {
      type: 'dir',
      children: {
        user: {
          type: 'dir',
          children: {
            'readme.txt': {
              type: 'file',
              content: '欢迎使用 MyCLI！\n输入 help 查看所有可用命令。',
            },
            'notes.md': {
              type: 'file',
              content: '# 我的笔记\n- 学习 CLI 的命令解析\n- 理解虚拟文件系统',
            },
            projects: { type: 'dir', children: {} },
          },
        },
      },
    },
    etc: {
      type: 'dir',
      children: {
        'motd': { type: 'file', content: 'Message of the day: keep learning!' },
      },
    },
  },
};

// 当前工作目录，用路径段数组表示。['home','user'] 代表 /home/user
let cwd = ['home', 'user'];

/* ---------------------------------------------------------------------
 * 路径工具函数
 * ------------------------------------------------------------------- */

// 把一段路径（可能含 . / .. / 绝对路径）解析成标准化的路径段数组
function resolvePath(input) {
  let segments;
  if (input.startsWith('/')) {
    segments = input.split('/'); // 绝对路径，从根开始
  } else {
    segments = [...cwd, ...input.split('/')]; // 相对路径，接在当前目录后
  }

  const result = [];
  for (const seg of segments) {
    if (seg === '' || seg === '.') continue;     // 忽略空段和 "."
    if (seg === '..') { result.pop(); continue; } // ".." 回上一级
    result.push(seg);
  }
  return result;
}

// 根据路径段数组，找到对应的节点（文件或目录）。找不到返回 null
function getNode(segments) {
  let node = fs;
  for (const seg of segments) {
    if (node.type !== 'dir' || !node.children[seg]) return null;
    node = node.children[seg];
  }
  return node;
}

// 把路径段数组拼成显示用的字符串，根目录显示为 "/"
function pathToString(segments) {
  return '/' + segments.join('/');
}

/* ---------------------------------------------------------------------
 * 2. 命令表
 *
 * 每个命令是一个函数：接收参数数组 args，返回字符串（输出内容）。
 * 返回的字符串里可以用 \n 换行。出错就返回以 "错误:" 开头的文本。
 * ------------------------------------------------------------------- */
const commands = {
  help(args) {
    const lines = ['可用命令：'];
    for (const name of Object.keys(commands).sort()) {
      lines.push(`  ${name.padEnd(10)} ${help[name] || ''}`);
    }
    lines.push('', '提示：↑/↓ 翻历史，Tab 补全命令，Ctrl+L 清屏');
    return lines.join('\n');
  },

  echo(args) {
    return args.join(' ');
  },

  pwd() {
    return pathToString(cwd);
  },

  ls(args) {
    const target = args[0] ? resolvePath(args[0]) : cwd;
    const node = getNode(target);
    if (!node) return `错误: ls: 路径不存在: ${args[0]}`;
    if (node.type === 'file') return args[0]; // ls 一个文件就显示它自己
    const names = Object.keys(node.children);
    if (names.length === 0) return '(空目录)';
    // 目录名加个 / 后缀，方便区分文件和文件夹
    return names
      .sort()
      .map((n) => (node.children[n].type === 'dir' ? n + '/' : n))
      .join('\n');
  },

  cd(args) {
    if (!args[0] || args[0] === '~') {
      cwd = ['home', 'user'];
      return '';
    }
    const target = resolvePath(args[0]);
    const node = getNode(target);
    if (!node) return `错误: cd: 路径不存在: ${args[0]}`;
    if (node.type !== 'dir') return `错误: cd: 不是目录: ${args[0]}`;
    cwd = target;
    return '';
  },

  cat(args) {
    if (!args[0]) return '错误: cat: 缺少文件名';
    const node = getNode(resolvePath(args[0]));
    if (!node) return `错误: cat: 文件不存在: ${args[0]}`;
    if (node.type !== 'file') return `错误: cat: 是一个目录: ${args[0]}`;
    return node.content;
  },

  mkdir(args) {
    if (!args[0]) return '错误: mkdir: 缺少目录名';
    const target = resolvePath(args[0]);
    const name = target.pop();
    const parent = getNode(target);
    if (!parent || parent.type !== 'dir') return `错误: mkdir: 上级目录不存在`;
    if (parent.children[name]) return `错误: mkdir: 已存在: ${args[0]}`;
    parent.children[name] = { type: 'dir', children: {} };
    return '';
  },

  touch(args) {
    if (!args[0]) return '错误: touch: 缺少文件名';
    const target = resolvePath(args[0]);
    const name = target.pop();
    const parent = getNode(target);
    if (!parent || parent.type !== 'dir') return `错误: touch: 上级目录不存在`;
    if (!parent.children[name]) {
      parent.children[name] = { type: 'file', content: '' };
    }
    return '';
  },

  // write 文件名 内容...  —— 把内容写入文件（覆盖）
  write(args) {
    if (args.length < 1) return '错误: write: 用法 write <文件> <内容>';
    const file = args[0];
    const content = args.slice(1).join(' ');
    const target = resolvePath(file);
    const name = target.pop();
    const parent = getNode(target);
    if (!parent || parent.type !== 'dir') return `错误: write: 上级目录不存在`;
    parent.children[name] = { type: 'file', content };
    return '';
  },

  rm(args) {
    if (!args[0]) return '错误: rm: 缺少文件名';
    const target = resolvePath(args[0]);
    const name = target.pop();
    const parent = getNode(target);
    if (!parent || !parent.children[name]) return `错误: rm: 不存在: ${args[0]}`;
    delete parent.children[name];
    return '';
  },

  // tree —— 递归打印目录树
  tree(args) {
    const start = args[0] ? resolvePath(args[0]) : cwd;
    const node = getNode(start);
    if (!node || node.type !== 'dir') return '错误: tree: 不是目录';
    const out = [pathToString(start)];
    function walk(n, prefix) {
      const names = Object.keys(n.children).sort();
      names.forEach((name, i) => {
        const last = i === names.length - 1;
        const child = n.children[name];
        out.push(prefix + (last ? '└── ' : '├── ') + name);
        if (child.type === 'dir') {
          walk(child, prefix + (last ? '    ' : '│   '));
        }
      });
    }
    walk(node, '');
    return out.join('\n');
  },

  date() {
    return new Date().toLocaleString('zh-CN');
  },

  whoami() {
    return 'user';
  },

  clear() {
    return { __clear: true }; // 特殊信号，terminal.js 会识别并清屏
  },
};

// 每个命令的一句话说明，给 help 用
const help = {
  help: '显示这个帮助',
  echo: '原样输出文字',
  pwd: '显示当前目录',
  ls: '列出目录内容',
  cd: '切换目录',
  cat: '查看文件内容',
  mkdir: '新建目录',
  touch: '新建空文件',
  write: 'write <文件> <内容> 写入文件',
  rm: '删除文件或目录',
  tree: '树状显示目录',
  date: '显示当前时间',
  whoami: '显示当前用户',
  clear: '清屏',
};

/* ---------------------------------------------------------------------
 * 3. 解析 + 分发：把一行输入跑起来
 *
 * 这是整个 CLI 的入口，terminal.js 每次回车都调用它。
 * ------------------------------------------------------------------- */
function runCommand(raw) {
  const input = raw.trim();
  if (input === '') return ''; // 空行直接忽略

  // 简单分词：按空格拆。第一个是命令名，剩下是参数。
  // （真实 shell 还要处理引号、转义，这里先做最朴素的版本）
  const parts = input.split(/\s+/);
  const name = parts[0];
  const args = parts.slice(1);

  const fn = commands[name];
  if (!fn) {
    return `错误: 未找到命令: ${name}（输入 help 查看可用命令）`;
  }
  return fn(args);
}

// 给 terminal.js 暴露需要的东西
window.MyCLI = {
  runCommand,
  getPrompt: () => `user@web:${pathToString(cwd)}$`,
  commandNames: () => Object.keys(commands),
};
