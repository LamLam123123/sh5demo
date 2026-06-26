// Vercel Serverless Function - Proxy cho Roblox API (tránh lỗi CORS)
// Endpoint: /api/roblox-proxy?action=search hoặc ?action=getuser&id=xxx

export default async function handler(req, res) {
  // Cho phép CORS từ mọi origin (vì web của mình gọi tới)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { action, id } = req.query;

  try {
    if (action === 'search') {
      // POST - Tìm user Roblox theo username
      let body = req.body;
      if (typeof body === 'string') {
        body = JSON.parse(body);
      }

      const response = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      return res.status(200).json(data);

    } else if (action === 'getuser' && id) {
      // GET - Lấy thông tin user (bao gồm bio) theo ID
      const response = await fetch(`https://users.roblox.com/v1/users/${id}`);
      const data = await response.json();
      return res.status(200).json(data);

    } else {
      return res.status(400).json({ error: 'Missing action parameter. Use ?action=search or ?action=getuser&id=xxx' });
    }
  } catch (error) {
    console.error('Roblox proxy error:', error);
    return res.status(500).json({ error: 'Proxy server error: ' + error.message });
  }
}
