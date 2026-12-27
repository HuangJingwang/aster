# 本地音乐目录 (`apps/web/public/audio`)

把你准备好的 `.mp3` / `.m4a` / `.wav` / `.ogg` / `.flac` 音频文件放到这个目录，或直接运行：

```bash
npm run music:sync -- "/path/to/赵雷 - 小行迹.mp3"
```

脚本会自动：
1. 复制音频到 `apps/web/public/audio/`（生成 URL 安全的英文文件名，不破坏中文显示标题）
2. 解析文件名与音频时长元数据（支持 `歌手 - 歌名.mp3` 格式）
3. 更新 `apps/web/content/music-playlist.json` 歌单清单
4. 校验每首歌的静态路径是否存在（`npm run music:validate`）

随后提交并推送即可在首页黑胶卡片与全站右下角迷你播放器中直接在线播放。
