const fs = require('fs');
const path = require('path');
const { createTextMessage, createFileMessage, listMessages, getMessageById } = require('../services/messageService.js');
const { randomUUID } = require('crypto');

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

async function postTextMessage(request, reply) {
  const { text } = request.body || {};
  if (!text) return reply.code(400).send({ error: 'text required' });
  const msg = await createTextMessage(request.user.id, text);
  reply.code(201).send(msg);
}

async function postFileMessage(request, reply) {
  const parts = request.parts();
  for await (const part of parts) {
    if (part.type === 'file' && part.fieldname === 'file') {
      const ext = path.extname(part.filename);
      const fname = `${randomUUID()}${ext}`;
      const filepath = path.join(UPLOAD_DIR, fname);
      await part.file.pipe(fs.createWriteStream(filepath));
      const msg = await createFileMessage(request.user.id, part.filename, filepath, part.mimetype);
      return reply.code(201).send(msg);
    }
  }
  return reply.code(400).send({ error: 'file field missing' });
}

async function getMessageList(request, reply) {
  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;
  const messages = await listMessages(limit, offset);
  reply.send({ messages });
}

async function getMessageContent(request, reply) {
  const id = parseInt(request.params.id);
  if (!id) return reply.code(400).send({ error: 'id required' });

  const msg = await getMessageById(id);
  if (!msg) return reply.code(404).send({ error: 'not found' });

  if (msg.type === 'text') {
    reply.header('Content-Type', 'text/plain; charset=utf-8');
    return reply.send(msg.text_content);
  }

  if (!msg.file_path || !fs.existsSync(msg.file_path))
    return reply.code(404).send({ error: 'file not found' });

  reply.header('Content-Type', msg.mime_type || 'application/octet-stream');
  return reply.send(fs.createReadStream(msg.file_path));
}

module.exports = {
  postTextMessage,
  postFileMessage,
  getMessageList,
  getMessageContent,
};
