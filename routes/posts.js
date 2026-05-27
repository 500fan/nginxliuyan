const express = require('express');
const router = express.Router();
const multer = require('multer');
const supabase = require('../supabase');

// 配置 multer 用于内存存储
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('只允许上传图片文件'), false);
    }
  }
});

// 上传图片到 Supabase Storage
async function uploadImage(file) {
  const fileName = `${Date.now()}-${file.originalname}`;
  const { data, error } = await supabase.storage
    .from('forum-images')
    .upload(fileName, file.buffer, {
      contentType: file.mimetype
    });

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from('forum-images')
    .getPublicUrl(fileName);

  return urlData.publicUrl;
}

// 获取帖子列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, category, search } = req.query;
    const limit = 10;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('posts')
      .select('*', { count: 'exact' })
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,content.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    res.json({
      posts: data,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 获取单个帖子及回复
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: post, error: postError } = await supabase
      .from('posts')
      .select('*')
      .eq('id', id)
      .single();

    if (postError) throw postError;

    const { data: replies, error: repliesError } = await supabase
      .from('replies')
      .select('*')
      .eq('post_id', id)
      .order('created_at', { ascending: true });

    if (repliesError) throw repliesError;

    res.json({ post, replies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 创建新帖子
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { title, content, author, category } = req.body;

    if (!title || !content || !author) {
      return res.status(400).json({ error: '标题、内容和作者为必填项' });
    }

    let imageUrl = null;
    if (req.file) {
      imageUrl = await uploadImage(req.file);
    }

    const { data, error } = await supabase
      .from('posts')
      .insert([{
        title,
        content,
        author,
        category: category || '闲聊',
        image_url: imageUrl,
        pinned: false
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 回复帖子
router.post('/:id/replies', upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { content, author } = req.body;

    if (!content || !author) {
      return res.status(400).json({ error: '内容和作者为必填项' });
    }

    let imageUrl = null;
    if (req.file) {
      imageUrl = await uploadImage(req.file);
    }

    const { data, error } = await supabase
      .from('replies')
      .insert([{
        post_id: id,
        content,
        author,
        image_url: imageUrl
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 删除帖子
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 先删除关联的回复
    await supabase.from('replies').delete().eq('post_id', id);

    // 删除帖子
    const { error } = await supabase.from('posts').delete().eq('id', id);

    if (error) throw error;

    res.json({ message: '帖子已删除' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
