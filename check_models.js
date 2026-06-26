const https = require('https');

https.get('https://openrouter.ai/api/v1/models', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const models = JSON.parse(data).data;
    const freeGemini = models.filter(m => 
      m.id.toLowerCase().includes('gemini') && 
      m.pricing && m.pricing.prompt === "0" && m.pricing.completion === "0"
    );
    console.log("Free Gemini Models:", freeGemini.map(m => m.id));
    
    const allFree = models.filter(m => m.pricing && m.pricing.prompt === "0" && m.pricing.completion === "0");
    console.log("Other Free Vision Models:", allFree.filter(m => m.architecture && m.architecture.modality && m.architecture.modality.includes('image')).map(m => m.id).slice(0, 5));
    console.log("Other Free Text Models:", allFree.map(m => m.id).slice(0, 5));
  });
}).on('error', err => console.log(err));
