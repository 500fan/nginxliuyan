# 论坛留言板

一个支持文字和图片上传的论坛式留言系统，使用 Node.js + Express + Supabase 构建。

## 功能特性

- 发表帖子（支持图片上传）
- 分类浏览（技术、生活、闲聊、求助）
- 搜索帖子
- 回复帖子（支持图片）
- 响应式设计

## 技术栈

- **后端**: Node.js + Express
- **数据库**: Supabase (PostgreSQL)
- **存储**: Supabase Storage (图片)
- **前端**: 原生 HTML/CSS/JS

## 部署步骤

### 1. Supabase 配置

1. 在 [supabase.com](https://supabase.com) 创建项目
2. 创建数据库表（见下方 SQL）
3. 创建 Storage Bucket `forum-images`（设为公开）
4. 获取 Project URL 和 anon key

### 2. 创建数据库表

在 Supabase SQL Editor 中执行：

```sql
-- 创建 posts 表
CREATE TABLE posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT DEFAULT '闲聊',
  image_url TEXT,
  pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建 replies 表
CREATE TABLE replies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_posts_category ON posts(category);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_replies_post_id ON replies(post_id);
```

### 3. 本地运行

```bash
# 安装依赖
npm install

# 设置环境变量
export SUPABASE_URL=your_supabase_url
export SUPABASE_ANON_KEY=your_supabase_anon_key

# 启动服务
npm start
```

访问 http://localhost:3000

### 4. 部署到 Render

1. 将代码推送到 GitHub
2. 在 [render.com](https://render.com) 创建新的 Web Service
3. 连接 GitHub 仓库
4. 设置环境变量 `SUPABASE_URL` 和 `SUPABASE_ANON_KEY`
5. 部署

## 项目结构

```
├── package.json
├── server.js          # Express 服务器
├── supabase.js        # Supabase 客户端
├── routes/
│   └── posts.js       # API 路由
├── public/
│   ├── index.html     # 主页面
│   ├── css/style.css  # 样式
│   └── js/app.js      # 前端逻辑
├── render.yaml        # Render 配置
└── .gitignore
```
