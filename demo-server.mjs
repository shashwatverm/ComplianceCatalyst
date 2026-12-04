import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Dependency-free preview server: serves the existing UI and its JSON fixtures.
// This is only a local demo fallback; the Spring Boot service remains the app backend.
const root = fileURLToPath(new URL('.', import.meta.url));
const fixturePath = join(root, 'backend/src/main/resources/mock-data/gst-api-responses.json');
const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
const records = fixture.taxpayerSearch;
const lookup = gstin => {
  const item = records.find(row => row.gstin.toUpperCase() === String(gstin || '').toUpperCase());
  if (!item) throw Object.assign(new Error('No demo record matches this GSTIN. Choose one of the sample records.'), { status: 404 });
  return item;
};
const stateCode = item => item.gstin.slice(0, 2);
const pan = item => item.gstin.slice(2, 12);
const state = item => item.pradr.addr.stcd;
const send = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      let result;
      if (url.pathname === '/api/demo/samples') {
        result = records.map(row => ({ gstin: row.gstin, legalName: row.lgnm, pan: pan(row) }));
      } else if (url.pathname === '/api/gstin/search') {
        const item = lookup(url.searchParams.get('gstin'));
        const { filingScore, filedPeriods, lateFilings, ...response } = item;
        result = { ...response, dty: 'Regular', cxdt: '', lstupdt: '22/10/2026', adadr: [] };
      } else if (url.pathname === '/api/gstin/verification/additional') {
        const item = lookup(url.searchParams.get('gstin'));
        result = { gstin: item.gstin, stateCode: stateCode(item), stateName: state(item), status: item.sts,
          validGstin: item.sts.toLowerCase() === 'active', pan: pan(item), bussNature: item.nba[0],
          regStartDate: item.rgdt, legalName: item.lgnm };
      } else if (url.pathname === '/api/gstin/verification/status') {
        const item = lookup(url.searchParams.get('gstin'));
        result = { gstin: item.gstin, stateCode: stateCode(item), stateName: state(item), status: item.sts,
          validGstin: item.sts.toLowerCase() === 'active' };
      } else if (url.pathname === '/api/gstin/pan-search') {
        const queryPan = String(url.searchParams.get('pan') || '').toUpperCase();
        const rows = records.filter(row => pan(row) === queryPan).map(row => ({ gstin: row.gstin, authStatus: row.sts, stateCd: stateCode(row) }));
        rows.push(...(fixture.panRegistrations[queryPan] || []));
        if (!rows.length) throw Object.assign(new Error('No demo registrations match this PAN.'), { status: 404 });
        result = { panNum: queryPan, gstinResList: rows };
      } else if (url.pathname === '/api/gstin/returns') {
        const item = lookup(url.searchParams.get('gstin'));
        const filedRows = Math.round(item.filedPeriods / 12 * fixture.returnPeriods.length);
        const rows = fixture.returnPeriods.map((period, index) => {
          const filed = index < filedRows;
          return { valid: filed ? 'Y' : 'N', mof: 'ONLINE', dof: filed ? period.dof : '', ret_prd: period.ret_prd,
            rtntype: period.rtntype, arn: filed ? `AA${stateCode(item)}${period.ret_prd}DEMO${index + 1}` : '',
            status: !filed ? 'Not filed' : index < item.lateFilings ? 'Filed late' : 'Filed' };
        }).filter(row => url.searchParams.get('type') === 'ALL' || row.rtntype === url.searchParams.get('type'));
        result = { fy: url.searchParams.get('fy'), EFiledlist: rows };
      } else {
        throw Object.assign(new Error('Unknown demo API route.'), { status: 404 });
      }
      return send(res, 200, result);
    }

    // The main application remains TypeScript + Vite. This preview serves a small
    // browser-compatible adapter in its place so the UI can be shown without npm.
    if (url.pathname === '/src/main.ts') {
      const source = await readFile(join(root, 'demo.js'), 'utf8');
      return send(res, 200, source, 'text/javascript; charset=utf-8');
    }
    const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const safePath = normalize(join(root, requested));
    if (!safePath.startsWith(root)) return send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
    const body = await readFile(safePath);
    const mime = ({ '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' })[extname(safePath)] || 'application/octet-stream';
    return send(res, 200, body, mime);
  } catch (error) {
    return send(res, error.status || 500, { message: error.message || 'Demo server error.' });
  }
});

const port = Number(process.env.PORT || 5173);
server.listen(port, '0.0.0.0', () => console.log(`GST metadata demo ready at http://localhost:${port}`));
