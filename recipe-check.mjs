import {chromium} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--single-process','--disable-extensions']});
try {
const p=await browser.newPage();
p.setDefaultTimeout(10000);
await p.goto('http://127.0.0.1:3100');
await p.getByRole('button',{name:'Meal planner',exact:true}).click();
await p.locator('.recipe-library input').fill('murgir jhol');
await p.getByRole('button',{name:/^Chicken Curry/}).click();
await p.getByRole('button',{name:'Generate list',exact:true}).click();
await p.getByText('Need 2000 g').first().waitFor();
console.log('Romanized search and serving calculation passed');
} catch(e) { console.error(e); process.exitCode=1; } finally { await browser.close(); }
