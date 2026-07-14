# 🎭 手势动作表情包生成器 (Gesture Emojis Generator)

这是一个好玩、现代且极其流畅的纯前端 Web 应用，能够通过摄像头实时捕捉用户的手势动作，自动识别并匹配网络热门表情包（如经典的 **熊猫头**、**神烦狗 Doge** 和 **悲伤蛙 Pepe**），并将用户的脸部/手部图像与表情包模版完美融合，生成带有趣味吐槽文字的专属表情包。

*   **✨ 实时演示 (Live Demo)**: *(部署到 Cloudflare Pages 后的域名)*
*   **🤖 技术驱动**: MediaPipe Hands + HTML5 Canvas + Vanilla JS

---

## 🌟 核心特色与功能

1.  **🚀 高精度动作捕捉**：
    *   利用 Google 的 **MediaPipe Hands** 实时追踪手部 21 个 3D 关键点。
    *   自适应估算头部/人脸包围盒，实现科技感十足的自动对焦框效果。
2.  **🤪 热门表情包实时匹配**：
    *   **点赞 (Thumbs Up) 👍**：自动切换为 **Doge** 表情包。
    *   **剪刀手 (Peace/Victory) ✌️**：自动切换为 **经典熊猫头** 表情包。
    *   **比心 (Finger Heart) 🫰**：自动切换为 **悲伤蛙 Pepe** 表情包。
    *   支持 OK👌、摇滚🤘、拳头✊等更多手势。
3.  **📸 智能手势保持触发 (倒计时自动拍照)**：
    *   只需做出特定的表情包手势并保持 **1.5秒**，系统会自动启动 **3秒倒计时** 拍照。无需手动点击，拍照仪式感满满！
4.  **⚡ 像素级黑白漫画滤镜**：
    *   将拍摄到的用户面部裁剪并应用高对比度的黑白漫画二值化处理，完美还原熊猫头表情包精髓。
    *   支持用户通过滑动条手动微调“漫画阈值”，轻松应对各种光线条件。
5.  **✏️ 自定义文字与样式**：
    *   可随意输入吐槽语、段子或表情包配文，字体大小、颜色和粗描边自动渲染，多行文字自动排版换行。
6.  **💾 一键导出与分享**：
    *   支持一键下载 500x500 标准尺寸的 PNG 表情包图片。
    *   支持一键复制到剪贴板，生成完毕即可直接粘贴发送到微信/QQ/Slack等聊天软件中。

---

## 🛠️ 技术栈与依赖说明

该项目为**纯静态 SPA 应用**，零后台服务器依赖，所有计算与图像处理均在用户本地浏览器完成，隐私安全度极高。

*   **核心逻辑**: `app.js`（视频流捕获、Canvas 图像融合、像素滤镜处理）
*   **手势检测**: `gesture.js`（基于 21 关键点相对几何位置的手势判定类）
*   **前端样式**: `style.css`（暗黑赛博霓虹风、毛玻璃拟物化设计）
*   **MediaPipe SDK**: 通过 CDN 动态引入 `https://cdn.jsdelivr.net/npm/@mediapipe/hands/`
*   **字体**: Google Fonts (Outfit & Noto Sans SC)

---

## 💻 本地运行指南

1.  **克隆仓库**：
    ```bash
    git clone https://github.com/zky1329519022-svg/Gesture-emojis.git
    cd Gesture-emojis
    ```
2.  **启动本地服务**：
    由于 MediaPipe 运行和摄像头访问需要安全上下文（HTTPS 或 Localhost），请通过简单的本地 Web 服务器打开页面，例如使用 VS Code 的 `Live Server` 插件，或者通过 Python/Node.js：
    *   **Python 3**: `python -m http.server 8000`
    *   **Node.js (http-server)**: `npx http-server -p 8000`
3.  **访问页面**：
    打开浏览器访问 `http://localhost:8000`，允许摄像头权限，即可开始体验。

---

## ☁️ Cloudflare Pages 部署教程

本项目非常适合通过 **Cloudflare Pages** 进行全球静态托管部署。部署流程如下：

1.  **登录 Cloudflare 控制台**：
    访问并登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)。
2.  **创建 Pages 项目**：
    *   依次点击 **Workers & Pages** -> **Create application** -> **Pages** -> **Connect to Git**。
    *   绑定您的 GitHub 账号，并选择本仓库 `zky1329519022-svg/Gesture-emojis`。
3.  **配置构建设置**：
    *   **Project name**: 自定义项目名称（如 `gesture-emojis`）。
    *   **Production branch**: 选择 `main`（或您的默认分支）。
    *   **Framework preset**: 选择 **`None`**（由于是纯静态单页，无需任何构建步骤）。
    *   **Build command**: 留空（不填）。
    *   **Build output directory**: 填写项目根目录，如果直接在根目录则填写 **`/`** 或留空。
4.  **保存并部署**：
    点击 **Save and Deploy**，Cloudflare 将在 1 分钟内克隆代码、分配唯一的 `*.pages.dev` 免费二级域名并发布至全球 CDN 节点。
5.  **后续更新**：
    每当您向 GitHub 提交新的 commit，Cloudflare Pages 将会自动触发构建与热部署，无需手动干预。

---

## 📜 开源协议

本项目采用 [MIT License](LICENSE) 许可。欢迎在日常聊天中用来制作属于自己的搞笑表情包！
