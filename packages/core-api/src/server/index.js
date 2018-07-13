import express from 'express';

const app = express();
app.get('/api', (req, res) => {
  res.json({
    message: 'I am a server route and can also be hot reloaded!3'
  });
});

export default app;
