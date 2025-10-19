const { postTextMessage, postFileMessage, getMessageList, getMessageContent } = require('../controllers/messageController.js');
const { fastifyAuthHook } = require('../auth.js');

async function messageRoutes(fastify) {
  const auth = fastifyAuthHook();

  fastify.post('/message/text', { preHandler: auth }, postTextMessage);
  fastify.post('/message/file', { preHandler: auth }, postFileMessage);
  fastify.get('/message/list', { preHandler: auth }, getMessageList);
  fastify.get('/message/content/:id', { preHandler: auth }, getMessageContent);
}

module.exports = messageRoutes;
