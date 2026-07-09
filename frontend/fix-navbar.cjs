const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'Navbar.jsx');
let content = fs.readFileSync(file, 'utf8');

// Replacements for Tailwind classes in Navbar to support dark mode correctly
content = content.replace(/text-white/g, 'text-slate-900 dark:text-white');
content = content.replace(/text-slate-300/g, 'text-slate-700 dark:text-slate-300');
content = content.replace(/text-slate-400/g, 'text-slate-600 dark:text-slate-400');
content = content.replace(/bg-white\/5/g, 'bg-slate-900/5 dark:bg-white/5');
content = content.replace(/bg-white\/10/g, 'bg-slate-900/10 dark:bg-white/10');
content = content.replace(/border-white\/10/g, 'border-slate-900/10 dark:border-white/10');
content = content.replace(/shadow-black\/50/g, 'shadow-slate-200/50 dark:shadow-black/50');
content = content.replace(/shadow-black\/40/g, 'shadow-slate-200/40 dark:shadow-black/40');
// Avoid double replacements if run multiple times
content = content.replace(/dark:text-slate-900 dark:text-white/g, 'text-slate-900 dark:text-white');
content = content.replace(/text-slate-900 dark:text-slate-900 dark:text-white/g, 'text-slate-900 dark:text-white');
content = content.replace(/text-slate-700 dark:text-slate-700 dark:text-slate-300/g, 'text-slate-700 dark:text-slate-300');
content = content.replace(/text-slate-600 dark:text-slate-600 dark:text-slate-400/g, 'text-slate-600 dark:text-slate-400');
content = content.replace(/bg-slate-900\/5 dark:bg-slate-900\/5 dark:bg-white\/5/g, 'bg-slate-900/5 dark:bg-white/5');

fs.writeFileSync(file, content, 'utf8');
console.log('Navbar updated');
