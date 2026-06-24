# MyCLI — 网页版命令行

一个跑在浏览器里的迷你 shell，带虚拟文件系统。纯前端、零依赖，**双击 `index.html` 即可运行**，不需要后端。

做这个项目是为了学习命令行（CLI）的工作原理：一行输入是怎么变成"命令 + 参数"，又是怎么被分发、执行的。

## 截图

```
user@web:/home/user$ help
user@web:/home/user$ tree
user@web:/home/user$ write hello.txt 你好 CLI
user@web:/home/user$ cat hello.txt
你好 CLI
```

## 功能

- 虚拟文件系统（不会动你电脑上的真实文件，安全）
- 命令：`help` `ls` `cd` `pwd` `cat` `mkdir` `touch` `write` `rm` `tree` `echo` `date` `whoami` `clear`
- 路径解析：支持 `.`、`..`、绝对路径 `/`、相对路径
- 终端体验：↑/↓ 翻历史、`Tab` 补全命令、`Ctrl+L` 清屏

## 快速开始

直接用浏览器打开 `index.html` 即可。

试试这串命令感受一下：

```
help
ls
tree
cd projects
write hello.txt 你好 CLI
cat hello.txt
```

## 项目结构

| 文件 | 作用 |
|------|------|
| `index.html` | 页面骨架：终端窗口 + 输入框 |
| `style.css` | 终端外观 |
| `shell.js` | **CLI 的大脑**：虚拟文件系统 + 命令解析 + 命令实现 |
| `terminal.js` | **界面层**：键盘、历史、Tab 补全、输出渲染 |

## 它是怎么工作的

一个命令行的本质就三步（都在 `shell.js` 的 `runCommand` 里）：

1. **解析** — 把 `write hello.txt 你好` 拆成命令名 `write` + 参数 `["hello.txt", "你好"]`
2. **分发** — 用命令名去 `commands` 命令表里查对应的函数
3. **执行** — 调用函数，返回输出

文件系统用嵌套对象模拟（`{ type: 'dir', children: {...} }`），路径解析（`.` / `..` / 绝对 / 相对）都在 `resolvePath` 里。

## 后续想法

- 支持管道 `ls | grep txt`
- 支持引号参数 `echo "a b"`
- 接一个 Node 后端执行真实命令

## License

MIT
