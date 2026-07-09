const fs = require('fs');
const path = require('path');

function fixThemeInJSX(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      fixThemeInJSX(fullPath);
    } else if (fullPath.endsWith('.jsx')) {
      let originalContent = fs.readFileSync(fullPath, 'utf8');
      let content = originalContent;

      // Make backgrounds adapt to light mode
      // Example: bg-slate-900 -> bg-slate-100 dark:bg-slate-900
      // Make sure not to double apply if it already has dark:
      
      content = content.replace(/(?<!dark:)bg-slate-950(?!(\/|\]))/g, 'bg-slate-50 dark:bg-slate-950');
      content = content.replace(/(?<!dark:)bg-slate-900(?!(\/|\]))/g, 'bg-slate-100 dark:bg-slate-900');
      content = content.replace(/(?<!dark:)bg-slate-800(?!(\/|\]))/g, 'bg-white dark:bg-slate-800');
      
      // With opacity
      content = content.replace(/(?<!dark:)bg-slate-900\/([0-9]+)/g, 'bg-slate-100/$1 dark:bg-slate-900/$1');
      content = content.replace(/(?<!dark:)bg-slate-800\/([0-9]+)/g, 'bg-white/$1 dark:bg-slate-800/$1');

      // Borders
      content = content.replace(/(?<!dark:)border-slate-800(?!(\/|\]))/g, 'border-slate-200 dark:border-slate-800');
      content = content.replace(/(?<!dark:)border-white\/([0-9]+)/g, 'border-slate-900/$1 dark:border-white/$1');
      content = content.replace(/(?<!dark:)border-white(?!(\/|\]))/g, 'border-slate-900 dark:border-white');

      // Text colors that are typically light on dark backgrounds
      // We skip text-white because it might be in primary buttons, we only replace it if we are sure, or leave text-white alone
      // We'll replace text-slate-300 and text-slate-200
      content = content.replace(/(?<!dark:)text-slate-200(?!(\/|\]))/g, 'text-slate-800 dark:text-slate-200');
      content = content.replace(/(?<!dark:)text-slate-300(?!(\/|\]))/g, 'text-slate-700 dark:text-slate-300');
      content = content.replace(/(?<!dark:)text-slate-400(?!(\/|\]))/g, 'text-slate-600 dark:text-slate-400');
      
      // bg-white/5 etc -> bg-slate-900/5 dark:bg-white/5
      content = content.replace(/(?<!dark:)bg-white\/([0-9]+)/g, 'bg-slate-900/$1 dark:bg-white/$1');
      
      // Cleanup double dark: if any
      content = content.replace(/dark:dark:/g, 'dark:');

      if (content !== originalContent) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated theme classes in ${fullPath}`);
      }
    }
  }
}

fixThemeInJSX(path.join(__dirname, 'src'));
console.log('JSX files processed.');
