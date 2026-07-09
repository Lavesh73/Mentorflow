const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const replacements = [
  { regex: /rgba\(255,\s*255,\s*255,\s*([\d.]+)\)/g, replace: 'rgba(var(--glass-color), $1)' },
  { regex: /rgba\(15,\s*23,\s*42,\s*([\d.]+)\)/g, replace: 'rgba(var(--dock-bg), $1)' },
  { regex: /#fff(fff)?\b/gi, replace: 'var(--text-primary)' },
  { regex: /#e2e8f0\b/gi, replace: 'var(--text-secondary)' },
  { regex: /#94a3b8\b/gi, replace: 'var(--text-muted)' },
  { regex: /#64748b\b/gi, replace: 'var(--text-subtle)' },
  { regex: /#1e293b\b/gi, replace: 'var(--bg-modal)' },
  { regex: /#0f172a\b/gi, replace: 'var(--bg-base)' },
];

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.css') && file !== 'index.css') { // Skip index.css for global replacements, we'll edit it manually
      let content = fs.readFileSync(fullPath, 'utf8');
      let modified = false;
      
      for (const { regex, replace } of replacements) {
        if (regex.test(content)) {
          content = content.replace(regex, replace);
          modified = true;
        }
      }
      
      if (modified) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated ${fullPath}`);
      }
    }
  }
}

processDirectory(srcDir);
console.log('CSS theme variables applied.');
