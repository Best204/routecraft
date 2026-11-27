const fs = require("fs");
const path = require("path");

const rootDir = path.join(__dirname, "..");
const appDir = path.join(rootDir, "app");
const dotNext = path.join(rootDir, ".next");
const typesAppDir = path.join(dotNext, "types", "app");
const serverAppDir = path.join(dotNext, "server", "app");

// Ensure root base directories exist
[dotNext, path.join(dotNext, "types"), typesAppDir, path.join(dotNext, "server"), serverAppDir].forEach((dir) => {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  } catch (e) {}
});

function precreateDirs(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const fullPath = path.join(dir, entry.name);
      const rel = path.relative(appDir, fullPath);
      const targetType = path.join(typesAppDir, rel);
      const targetServer = path.join(serverAppDir, rel);
      try {
        if (!fs.existsSync(targetType)) fs.mkdirSync(targetType, { recursive: true });
        if (!fs.existsSync(targetServer)) fs.mkdirSync(targetServer, { recursive: true });
      } catch (e) {}
      precreateDirs(fullPath);
    }
  }
}

try {
  precreateDirs(appDir);
} catch (e) {}
