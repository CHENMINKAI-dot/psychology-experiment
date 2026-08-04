const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const index = read('index.html');
const planExecution = read('js/phases/plan-execution.js');

assert.match(index.slice(0, 256), /<meta charset=["']UTF-8["'][^>]*>/i, 'index.html must declare UTF-8 before visible content');
assert.ok(planExecution.includes('祭司试炼'), 'ring task title must remain readable Chinese');
assert.ok(planExecution.includes('拖动滑块设定估计区间'), 'ring task description must remain readable Chinese');
assert.ok(planExecution.includes('开始试炼'), 'trial button label must remain readable Chinese');
assert.ok(planExecution.includes('挑战巨龙'), 'dragon button label must remain readable Chinese');
assert.doesNotMatch(planExecution, /绁徃璇曠偧|鎷栧姩婊戝潡|寮€濮嬭瘯鐐?|鎸戞垬宸ㄩ緳|瑙勫垝鎵ц/, 'visible runtime text must not contain mojibake');

console.log('PASS: page and runtime text encoding contracts are present');
