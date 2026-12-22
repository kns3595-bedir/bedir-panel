/* Panel testi: sahte veriyle sayfayı açar. Çalıştırma: node tests/panel.test.cjs (playwright gerekir) */
const {chromium} = require('playwright'); const assert = require('assert'); const {readFileSync} = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'); const read = (f) => readFileSync(path.join(root, f), 'utf8');
const pad = (n) => String(n).padStart(2, '0');
const tr = (d) => pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
const data = (age) => ({guncelleme: tr(new Date(Date.now() - age)), bugun: new Date().toISOString().slice(0, 10), mt_tarih: '2026-01-01', loads: [], trucks: [], fleet: [], matches: [], mgroups: [], other: [], mt: [],
  quotes: [{id: 'q1', firma: 'Deneme', firma_k: 'Deneme', durum: 'Yeni', dil: 'tr', para: 'EUR', cikis: 'TR', varis: 'DE', cikis_adres: 'Kayseri', varis_adres: 'Berlin', teklif_metni: 'Fiyat: [FİYAT]', bekleme: 0}]});
(async () => {
  const b = await chromium.launch();
  const open = async (age) => {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', r => r.request().url().startsWith('http') ? r.abort() : r.continue());
    await p.setContent('<div id="appRoot"></div>');
    await p.addStyleTag({content: read('vendor/leaflet.css') + read('app.css')});
    for (const f of ['vendor/leaflet.js', 'vendor/leaflet.markercluster.js']) await p.addScriptTag({content: read(f)});
    await p.evaluate(d => { window.EMBEDDED_DATA = d; }, data(age));
    await p.addScriptTag({content: read('app.tpl.js')}); await p.waitForTimeout(200);
    assert.deepStrictEqual(errs, []); return p;
  };
  const p = await open(30 * 864e5);
  assert.match(await p.textContent('.stale'), /30 gün önce/);
  await p.click('[data-show=q1]'); assert.ok(await p.isVisible('#qt-q1'), 'Teklif metnini gör');
  const cases = {'4500': '4.500,00 EUR', '4.500': '4.500,00 EUR', '4,500': '4.500,00 EUR', '4.500,00': '4.500,00 EUR', '4,500.00': '4.500,00 EUR', '4500,5': '4.500,50 EUR', '12.500 €': '12.500,00 EUR', '1.250.000': '1.250.000,00 EUR'};
  for (const [typed, want] of Object.entries(cases)) {
    await p.fill('.pin >> nth=0', typed);
    assert.strictEqual((await p.textContent('#qt-q1')).trim(), 'Fiyat: ' + want, typed);
  }
  if (process.argv[2]) await p.screenshot({path: process.argv[2]});
  assert.strictEqual(await (await open(36e5)).locator('.stale').count(), 0);
  await b.close(); console.log('Tüm kontroller geçti');
})().catch(e => { console.error(e); process.exit(1); });
