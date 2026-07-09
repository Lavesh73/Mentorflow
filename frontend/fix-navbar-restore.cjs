const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'Navbar.jsx');
let content = fs.readFileSync(file, 'utf8');

// Restore text-white for primary buttons and logo
content = content.replace(/gradient-primary text-slate-900 dark:text-white/g, 'gradient-primary text-white');
content = content.replace(/gradient-primary(.*?)text-slate-900 dark:text-white/g, 'gradient-primary$1text-white');
content = content.replace(/text-slate-900 dark:text-white(.*?)gradient-primary/g, 'text-white$1gradient-primary');
content = content.replace(/<span className="text-slate-900 dark:text-white font-bold text-sm">M<\/span>/g, '<span className="text-white font-bold text-sm">M</span>');
content = content.replace(/<span className="text-slate-900 dark:text-white(.*?)M<\/span>/g, '<span className="text-white$1M</span>');
// Restore 'text-white' for primary button sign up
content = content.replace(/text-slate-900 dark:text-white gradient-primary text-center/g, 'text-white gradient-primary text-center');

fs.writeFileSync(file, content, 'utf8');
console.log('Navbar text-white restored for primary items');
