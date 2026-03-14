import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db from './db.ts';

const app = express();
const PORT = 3000;

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

app.use('/uploads', express.static(uploadsDir));
app.use(express.json({ limit: '50mb' }));

// API route for image upload
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ url });
});

// Database helper functions
function getFullRegistry() {
  const layers = db.prepare('SELECT * FROM layers').all() as any[];
  const nodes = db.prepare('SELECT * FROM nodes').all() as any[];
  
  const registry: any = {};
  for (const layer of layers) {
    registry[layer.id] = {
      ...layer,
      macroVictory: layer.macroVictory || '',
      compass: layer.compass || '',
      rollingRadar: layer.rollingRadar || '',
      nodes: []
    };
  }
  
  for (const node of nodes) {
    if (registry[node.layerId]) {
      registry[node.layerId].nodes.push({
        id: node.id,
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
        label: node.label,
        content: node.content,
        linkedLayerId: node.linkedLayerId,
        // --- V3 ARCHITECTURE PARSING ---
        keepInMind: node.keepInMind || '',
        captainsLog: node.captainsLog ? JSON.parse(node.captainsLog) : [],
        externalPortals: node.externalPortals ? JSON.parse(node.externalPortals) : [],
        requiresCheckout: node.requiresCheckout === 1, // Convert SQLite 1/0 to JS Boolean
        wbsSector: node.wbsSector || '',
        tulpeeAvatar: node.tulpeeAvatar || ''
      });
    }
  }
  
  // Initialize root if not exists
  if (!registry['root']) {
    const rootLayer = {
      id: 'root',
      parentId: null,
      name: 'Home',
      backgroundUrl: 'https://picsum.photos/seed/nexus_start/1920/1080?blur=2',
      northStar: 'Map the Rabbit Holes.',
      macroVictory: '',
      compass: '',
      rollingRadar: '',
      nodes: [
        { 
          id: 'n1', x: 400, y: 300, width: 128, height: 128, label: 'Start Here', content: 'Welcome to your Visual Nexus.',
          keepInMind: '', captainsLog: [], externalPortals: [], requiresCheckout: false, wbsSector: '0.0_SYSTEM'
        },
      ]
    };
    saveRegistry({ root: rootLayer });
    return { root: rootLayer };
  }
  
  return registry;
}

function saveRegistry(registry: any) {
  const insertLayer = db.prepare(`
    INSERT OR REPLACE INTO layers (id, parentId, name, backgroundUrl, northStar, macroVictory, compass, rollingRadar)
    VALUES (@id, @parentId, @name, @backgroundUrl, @northStar, @macroVictory, @compass, @rollingRadar)
  `);
  
  // --- V3 SCHEMA INJECTION ---
  const insertNode = db.prepare(`
    INSERT OR REPLACE INTO nodes 
    (id, layerId, x, y, width, height, label, content, linkedLayerId, keepInMind, captainsLog, externalPortals, requiresCheckout, wbsSector, tulpeeAvatar)
    VALUES 
    (@id, @layerId, @x, @y, @width, @height, @label, @content, @linkedLayerId, @keepInMind, @captainsLog, @externalPortals, @requiresCheckout, @wbsSector, @tulpeeAvatar)
  `);
  
  const deleteNodes = db.prepare('DELETE FROM nodes');
  const deleteLayers = db.prepare('DELETE FROM layers');
  
  const transaction = db.transaction(() => {
    deleteNodes.run();
    deleteLayers.run();
    
    for (const layerId in registry) {
      const layer = registry[layerId];
      insertLayer.run({
        id: layer.id,
        parentId: layer.parentId,
        name: layer.name,
        backgroundUrl: layer.backgroundUrl,
        northStar: layer.northStar,
        macroVictory: layer.macroVictory || '',
        compass: layer.compass || '',
        rollingRadar: layer.rollingRadar || ''
      });
      
      for (const node of layer.nodes) {
        insertNode.run({
          id: node.id,
          layerId: layer.id,
          x: node.x,
          y: node.y,
          width: node.width,
          height: node.height,
          label: node.label,
          content: node.content,
          linkedLayerId: node.linkedLayerId,
          // --- V3 ARCHITECTURE SERIALIZATION ---
          keepInMind: node.keepInMind || '',
          captainsLog: node.captainsLog ? JSON.stringify(node.captainsLog) : JSON.stringify([]),
          externalPortals: node.externalPortals ? JSON.stringify(node.externalPortals) : JSON.stringify([]),
          requiresCheckout: node.requiresCheckout ? 1 : 0, // Convert JS Boolean to SQLite 1/0
          wbsSector: node.wbsSector || '',
          tulpeeAvatar: node.tulpeeAvatar || ''
        });
      }
    }
  });
  
  transaction();
}

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    // Send initial state
    ws.send(JSON.stringify({ type: 'INIT', registry: getFullRegistry() }));

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'SYNC') {
          saveRegistry(data.registry);
          // Broadcast to other clients
          wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({ type: 'SYNC', registry: data.registry }));
            }
          });
        }
      } catch (e) {
        console.error('WebSocket message error:', e);
      }
    });
  });
}

startServer();