// M A Products INDIA -- public endpoints for the ORDER FORM (order.maproductsindia.com)
// and the public document check (order.maproductsindia.com/verify).
//
// Why they live here: the old public functions (publicGetCatalog, publicTrackOrder)
// sit in the other codebase whose source is not on this computer. These are NEW,
// separate functions; the old ones keep running untouched and the form falls back
// to them if these are not deployed yet. Order SUBMIT, party verify and visit logs
// still use the old functions.
//
// Reads are kept low on purpose: the catalog and the stock are kept in memory for a
// short time, so a hundred visitors cost about the same as one.
'use strict';
const { onRequest } = require('firebase-functions/v2/https');
const core = require('./core');

const CATALOG_TTL_MS = 2 * 60 * 1000;
const CUSTOMERS_TTL_MS = 5 * 60 * 1000;
const STOCK_TTL_MS = 60 * 1000;
const PUBLIC_FLAG_TTL_MS = 60 * 1000;
const MAX_PARTY_RESULTS = 8;
const MAX_PHONE_RESULTS = 10;
const ETA_FRESH_MS = 36 * 3600 * 1000; // ROUND 130 -- an estimate older than this is not shown (admin's phone refreshes it daily)

module.exports = function makeFormFunctions(db){
  // ---- small helpers ----
  const mem = {};
  async function cached(key, ttl, load){
    const now = Date.now(), c = mem[key];
    if(c && now - c.at < ttl) return c.val;
    if(c && c.loading) return c.loading;
    const loading = load().then(val=>{ mem[key] = { at:Date.now(), val }; return val; })
      .catch(e=>{ if(mem[key]) delete mem[key].loading; throw e; });
    mem[key] = Object.assign({}, c || {}, { loading });
    return loading;
  }
  // per-instance limiter: costs no Firestore reads (good enough for a public form)
  const hits = new Map();
  function tooMany(kind, ip, limit){
    const minute = Math.floor(Date.now() / 60000), k = kind + '|' + ip;
    const h = hits.get(k);
    if(!h || h.minute !== minute){ hits.set(k, { minute, n:1 }); if(hits.size > 5000) hits.clear(); return false; }
    h.n++;
    return h.n > limit;
  }
  function clientIp(req){
    const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    return xf || req.ip || 'unknown';
  }
  function guard(res, req, kind, limit){
    res.set('Cache-Control', 'no-store');
    if(req.method === 'OPTIONS'){ res.status(204).send(''); return false; }
    if(req.method !== 'GET' && req.method !== 'POST'){ res.status(405).json({ error:'GET only' }); return false; }
    if(tooMany(kind, clientIp(req), limit)){ res.set('Retry-After', '60'); res.status(429).json({ error:'Too many requests -- please wait a minute.' }); return false; }
    return true;
  }
  const param = (req, k)=>{ const b = (req.body && typeof req.body === 'object') ? req.body : {}; return String((req.query && req.query[k]) != null ? req.query[k] : (b[k] != null ? b[k] : '')).trim(); };
  const num = v=>(typeof v === 'number' && isFinite(v)) ? v : null;
  const str = (v, max)=>v == null ? '' : String(v).slice(0, max || 200);
  const dayKey = v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null;
  // ROUND 130 -- the estimated dispatch day the admin's OMS keeps on the order (only while fresh)
  const etaOf = o=>(dayKey(o.etaDay) && (Date.now() - (Number(o.etaAt) || 0)) < ETA_FRESH_MS) ? o.etaDay : null;
  // ROUND 170 -- the GST bill number, once the office software has made it (billPull "billed"). Never the challan.
  const gstOf = o=>{ const g = o && o.billDone && o.billDone.gst; return (g && g.no) ? { no: str(g.no, 60), at: num(Number(g.at)) } : null; };

  // ---- data (cached) ----
  const loadCatalog = ()=>cached('catalog', CATALOG_TTL_MS, async ()=>{
    const s = await db.collection('catalogItems').get();
    return s.docs.map(d=>{ const x = d.data() || {};
      return { key: str(x.key || d.id, 160), name: str(x.name, 120), size: str(x.size, 40), mrp: num(Number(x.mrp)) ?? 0, cat: str(x.cat, 80), caseSize: num(Number(x.caseSize)) || null,
        hide: x.webHide === true }; // ROUND 186 -- an OMS-only item (Catalog: "Don't show on the order website")
    }).filter(x=>x.name && x.size);
  });
  const loadCustomers = ()=>cached('customers', CUSTOMERS_TTL_MS, async ()=>{
    const s = await db.collection('customers').get();
    return s.docs.map(d=>{ const x = d.data() || {}; return { id: d.id, name: str(x.name, 120), city: str(x.city, 80), lower: String(x.name || '').toLowerCase() }; }).filter(x=>x.name);
  });
  const loadReadyStock = ()=>cached('stock', STOCK_TTL_MS, async ()=>{
    const s = await db.collection('stock').doc('current').get();
    return (s.exists && s.data().readyStock) || {};
  });
  const loadPublicFlag = ()=>cached('verifyPublic', PUBLIC_FLAG_TTL_MS, async ()=>{
    const s = await db.collection(core.COL.meta).doc('status').get();
    return !!(s.exists && s.data().publicEnabled);
  });

  // what a customer may see about an order (nothing internal: no staff names, notes or money)
  function orderForCustomer(o, cust){
    const c = cust || {};
    return {
      id: o.id, orderNumber: str(o.orderNumber, 40) || null, status: str(o.status, 20) || 'pending', createdAt: num(o.createdAt),
      customerName: str(c.name || o.customerName, 120), customerPhone: str(c.phone || o.customerPhone, 20),
      customerCity: str(c.city || o.customerCity, 80), customerAddress: str(c.address || o.customerAddress, 300), customerGstin: str(c.gstin || o.customerGstin, 20),
      items: (Array.isArray(o.items) ? o.items : []).map(i=>({ key: str(i.key, 160), name: str(i.name, 120), size: str(i.size, 40), qty: num(Number(i.qty)) || 0, cancelled: !!i.cancelled })),
      transportName: str(o.transportName, 120) || null, totalCases: num(Number(o.totalCases)) || null,
      lrNumber: str(o.lrNumber, 60) || null, photoType: str(o.photoType, 20) || null,
      lrPhotoUrl: str(o.lrPhotoUrl, 500) || null, lrFileId: str(o.lrFileId, 200) || null, lrUploadedAt: num(o.lrUploadedAt),
      dispatchedAt: num(o.dispatchedAt), processedAt: num(o.processedAt),
      dispatchOn: dayKey(o.dispatchOn),
      etaDay: etaOf(o), // ROUND 130
      gstBill: gstOf(o), // ROUND 170
    };
  }
  function orderSummary(o){
    return { orderNumber: str(o.orderNumber, 40) || null, status: str(o.status, 20) || 'pending', createdAt: num(o.createdAt),
      customerName: str(o.customerName, 120), transportName: str(o.transportName, 120) || null,
      dispatchedAt: num(o.dispatchedAt), processedAt: num(o.processedAt),
      dispatchOn: dayKey(o.dispatchOn), etaDay: etaOf(o), gstBill: gstOf(o) };
  }

  const fns = {};

  // Catalog for the form. No customer list any more (names are searched on the server: formParty).
  fns.formCatalog = onRequest({ cors:true }, async (req, res)=>{
    if(!guard(res, req, 'cat', 60)) return;
    // ROUND 186 -- OMS-only items never leave the server
    try{ const items = (await loadCatalog()).filter(x=>!x.hide).map(x=>({ key:x.key, name:x.name, size:x.size, mrp:x.mrp, cat:x.cat, caseSize:x.caseSize }));
      res.status(200).json({ data:{ catalogItems: items }, at: Date.now() }); }
    catch(e){ console.error('formCatalog', e); res.status(500).json({ error:'Could not load the catalog' }); }
  });

  // Party name suggestions while typing (4+ letters). Name and city only.
  fns.formParty = onRequest({ cors:true }, async (req, res)=>{
    if(!guard(res, req, 'party', 40)) return;
    const q = param(req, 'q').toLowerCase().slice(0, 60);
    if(q.length < 4){ res.status(200).json({ data:{ parties: [] } }); return; }
    try{
      const all = await loadCustomers();
      const starts = [], has = [];
      for(const c of all){ if(c.lower.startsWith(q)) starts.push(c); else if(c.lower.includes(q)) has.push(c); if(starts.length >= MAX_PARTY_RESULTS) break; }
      const parties = starts.concat(has).slice(0, MAX_PARTY_RESULTS).map(c=>({ id:c.id, name:c.name, city:c.city }));
      res.status(200).json({ data:{ parties } });
    }catch(e){ console.error('formParty', e); res.status(500).json({ error:'Could not search right now' }); }
  });

  // Tracking. mode=byId (the private link: full order) or mode=byPhone (status list only).
  fns.formTrack = onRequest({ cors:true }, async (req, res)=>{
    if(!guard(res, req, 'track', 30)) return;
    const mode = param(req, 'mode');
    try{
      if(mode === 'byId'){
        const id = param(req, 'orderId');
        if(!id || id.length > 120 || /[\/]/.test(id)){ res.status(200).json({ data:{ order:null } }); return; }
        const s = await db.collection('orders').doc(id).get();
        if(!s.exists){ res.status(200).json({ data:{ order:null } }); return; }
        const o = Object.assign({}, s.data(), { id: s.id });
        let cust = null;
        if(o.customerId){ try{ const cs = await db.collection('customers').doc(String(o.customerId)).get(); if(cs.exists) cust = cs.data(); }catch(e){} }
        const order = orderForCustomer(o, cust);
        const stock = await loadReadyStock().catch(()=>({}));
        const readyStock = {};
        order.items.forEach(i=>{ if(i.key && typeof stock[i.key] === 'number') readyStock[i.key] = stock[i.key]; });
        res.status(200).json({ data:{ order, readyStock } });
        return;
      }
      if(mode === 'byPhone'){
        const phone = param(req, 'phone');
        if(!/^\d{10}$/.test(phone)){ res.status(400).json({ error:'Enter a valid 10-digit WhatsApp number.' }); return; }
        const s = await db.collection('orders').where('customerPhone', '==', phone).get();
        const orders = s.docs.map(d=>d.data()).sort((a,b)=>(b.createdAt || 0) - (a.createdAt || 0)).slice(0, MAX_PHONE_RESULTS).map(orderSummary);
        res.status(200).json({ data:{ orders } });
        return;
      }
      res.status(400).json({ error:'mode must be byId or byPhone' });
    }catch(e){ console.error('formTrack', e); res.status(500).json({ error:'Could not load right now' }); }
  });

  // "Fill my last order": only for a party that just proved the last 4 digits of its number.
  const lastTries = new Map();
  fns.formLastOrder = onRequest({ cors:true }, async (req, res)=>{
    if(!guard(res, req, 'last', 20)) return;
    const customerId = param(req, 'customerId'), last4 = param(req, 'last4');
    if(!customerId || customerId.length > 120 || /[\/]/.test(customerId) || !/^\d{4}$/.test(last4)){ res.status(200).json({ ok:false }); return; }
    // at most 6 wrong tries per party per hour (per instance)
    const hour = Math.floor(Date.now() / 3600000), t = lastTries.get(customerId);
    if(t && t.hour === hour && t.n >= 6){ res.status(429).json({ error:'Too many tries -- please wait.' }); return; }
    try{
      const cs = await db.collection('customers').doc(customerId).get();
      const phone = cs.exists ? String(cs.data().phone || '').replace(/\D/g, '') : '';
      if(!phone || phone.slice(-4) !== last4){
        lastTries.set(customerId, { hour, n: (t && t.hour === hour ? t.n : 0) + 1 });
        res.status(200).json({ ok:false });
        return;
      }
      const s = await db.collection('orders').where('customerId', '==', customerId).get();
      const last = s.docs.map(d=>d.data()).filter(o=>o.status !== 'rejected' && Array.isArray(o.items) && o.items.some(i=>!i.cancelled))
        .sort((a,b)=>(b.createdAt || 0) - (a.createdAt || 0))[0];
      if(!last){ res.status(200).json({ ok:true, order:null }); return; }
      // ROUND 186 -- OMS-only items (not on the website) are left out of "Fill my last order"
      let hid = new Set(); try{ hid = new Set((await loadCatalog()).filter(x=>x.hide).map(x=>x.key)); }catch(e){}
      res.status(200).json({ ok:true, order:{ createdAt: num(last.createdAt), orderNumber: str(last.orderNumber, 40) || null,
        items: last.items.filter(i=>!i.cancelled && !hid.has(str(i.key, 160))).map(i=>({ key: str(i.key, 160), name: str(i.name, 120), size: str(i.size, 40), qty: num(Number(i.qty)) || 0 })) } });
    }catch(e){ console.error('formLastOrder', e); res.status(500).json({ error:'Could not load right now' }); }
  });

  // Public document check (the /verify page). Works only while admin has it switched on in OMS.
  fns.verifyPublic = onRequest({ cors:true }, async (req, res)=>{
    if(!guard(res, req, 'vpub', 30)) return;
    try{
      if(!(await loadPublicFlag())){ res.status(200).json({ result:'off' }); return; }
      const ip = clientIp(req);
      if(await core.overLimit(db, 'pub|' + ip, 15)){ res.set('Retry-After', '60'); res.status(429).json({ error:'Too many checks -- please wait a minute.' }); return; }
      const r = await core.checkDoc(db, param(req, 'ref'), param(req, 'code'));
      if(r.result !== 'bad_input') await core.logCheck(db, r, { source:'public', ip: core.sha256(ip).slice(0, 16) });
      res.status(200).json(r);
    }catch(e){ console.error('verifyPublic', e); res.status(500).json({ error:'Could not check right now' }); }
  });

  return fns;
};
