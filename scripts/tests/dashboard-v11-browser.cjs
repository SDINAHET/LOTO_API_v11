/* Local browser smoke test with artificial fixture data, no production requests. */
const {chromium}=require("playwright"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../../src/main/resources/static");
const fixtures=[{dateDeTirage:"28/12/2026",boule1:6,boule2:18,boule3:28,boule4:35,boule5:46,numeroChance:10}];
const mime={".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".png":"image/png",".webp":"image/webp",".woff2":"font/woff2",".json":"application/json"};
const server=http.createServer((req,res)=>{
 let f=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);if(f===root)f=path.join(root,"index.html");
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{"content-type":mime[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(res);
});
(async()=>{
 let browser;
 try {
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const local="http://127.0.0.1:"+server.address().port;
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[],network=[];
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>{
   const url=route.request().url();network.push(url);
   if(url.includes("/api/historique/last6"))return route.fulfill({status:200,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(fixtures)});
   if(url.includes("/api/"))return route.fulfill({status:401,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:"{}"});
   return url.startsWith(local+"/")?route.continue():route.abort();
  });
  await page.addInitScript(()=>localStorage.setItem("cookieConsent","rejected"));
  await page.goto(local+"/");
  await page.waitForSelector("#latestWinningNumbers .dashboard-ball:not(.dashboard-placeholder)");
  assert.deepEqual(await page.locator("#latestWinningNumbers .dashboard-ball").allTextContents(),["6","18","28","35","46","10"]);
  assert.equal(await page.locator("#last6 .result-card").count(),1);
  await page.locator("#quickNumbers").fill("1 6 18 30 46");await page.locator("#quickChance").fill("10");
  await page.locator("#checkTicketBtn").click();assert.match(await page.locator("#quickTicketResult").innerText(),/3 \/ 5/);
  await page.locator("#dashboardTheme").click();assert.equal(await page.locator("body").getAttribute("data-dashboard-theme"),"light");
  await page.locator("#dashboardTheme").click();await page.locator("#refreshLatest").click();
  await page.waitForFunction(()=>document.getElementById("latestStatus").textContent.includes("vérifié"));
  assert.ok(!network.some(url=>url.includes("overpass-api.de")||url.includes("tile.openstreetmap")));
  await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log("PASS dashboard browser smoke: data, comparison, theme, refresh, map deferred, mobile");
 }finally{if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
