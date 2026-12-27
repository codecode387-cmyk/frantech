/* Payment history, PDF download and admin data backup */
window.FH = (function () {
  const esc = s => App.esc(String(s == null ? '' : s));
  const loaded = {};
  const lib = url => loaded[url] || (loaded[url] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = url; s.onload = ok;
    s.onerror = () => { delete loaded[url]; no(new Error('Download tool did not load. Check your internet.')); };
    document.head.appendChild(s);
  }));
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
  async function all(make) {
    let rows = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await make().range(i, i + 999);
      if (error) throw error;
      rows = rows.concat(data);
      if (data.length < 1000) return rows;
    }
  }
  const day = d => d ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos' }) : '-';
  const money = n => 'NGN ' + Number(n || 0).toLocaleString('en-NG');

  async function records(uid) {
    const [c, p, g, m] = await Promise.all([
      all(() => { let q = sb.from('contributions').select('*').eq('status', 'confirmed').order('submitted_at'); return uid ? q.eq('user_id', uid) : q; }),
      all(() => sb.from('payouts').select('*').order('group_id').order('period')),
      all(() => sb.from('groups').select('*').order('id')),
      all(() => sb.from('group_members').select('*').order('group_id').order('slot'))]);
    const group = id => g.find(x => x.id === id) || {};
    const rows = c.map(x => ({ at: x.confirmed_at || x.reviewed_at || x.submitted_at, type: 'Contribution', uid: x.user_id, gid: x.group_id, period: x.period, amount: x.amount }));
    p.forEach(x => {
      const mem = m.find(y => y.group_id === x.group_id && (x.user_id ? y.user_id === x.user_id : y.slot === x.period)) || {};
      if (uid && mem.user_id !== uid) return;
      rows.push({ at: x.paid_at || x.created_at, type: 'Payout', uid: mem.user_id, gid: x.group_id, period: x.period, amount: x.amount || x.payout_amount || App.pot(group(x.group_id)) });
    });
    rows.forEach(r => {
      r.group = group(r.gid).title || 'Group';
      r.member = (m.find(y => y.group_id === r.gid && y.user_id === r.uid) || {}).full_name || 'Member';
    });
    return rows.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
  }
  const total = (rows, type) => money(rows.filter(r => r.type === type).reduce((s, r) => s + Number(r.amount || 0), 0));

  async function pdf(rows, admin) {
    await lib(CDN + 'jspdf/2.5.1/jspdf.umd.min.js');
    await lib(CDN + 'jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
    const doc = new window.jspdf.jsPDF({ orientation: admin ? 'landscape' : 'portrait' });
    doc.text('Frantech Ajo - Payment history', 14, 15);
    doc.setFontSize(10);
    doc.text('Contributions: ' + total(rows, 'Contribution') + '   Payouts: ' + total(rows, 'Payout') + '   Printed ' + day(new Date()), 14, 22);
    const cols = ['Date', 'Type', 'Group', 'Period', 'Amount'].concat(admin ? ['Member'] : []);
    doc.autoTable({ startY: 27, head: [cols], headStyles: { fillColor: [11, 143, 69] },
      body: rows.map(r => [day(r.at), r.type, r.group, r.period, money(r.amount)].concat(admin ? [r.member] : [])) });
    doc.save('frantech-payments.pdf');
  }

  async function render(box, uid) {
    box.innerHTML = '<p>Loading...</p>';
    try {
      const rows = await records(uid);
      box.innerHTML = '<p class="font-label-lg text-label-lg">Contributions: ' + total(rows, 'Contribution') + '<br>Payouts: ' + total(rows, 'Payout') + '</p>' +
        '<button type="button" class="press h-12 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg">Download PDF</button>' +
        (rows.map(r => '<div class="rounded-xl bg-surface-container-low p-3"><div class="flex justify-between gap-2"><b>' + r.type + '</b><b>' + money(r.amount) + '</b></div><p class="font-body-sm text-body-sm text-on-surface-variant">' + esc(r.group) + ', period ' + esc(r.period) + ', ' + day(r.at) + (uid ? '' : '<br>' + esc(r.member)) + '</p></div>').join('') || '<p>No accepted payments yet.</p>');
      const b = box.querySelector('button');
      b.onclick = () => pdf(rows, !uid).catch(e => App.toast(e.message, false));
    } catch (e) { box.innerHTML = '<p class="text-error">' + esc(e.message) + '</p>'; }
  }

  async function open() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const w = document.createElement('div');
    w.className = 'fixed inset-0 z-[90] bg-surface text-on-surface overflow-y-auto p-4';
    w.innerHTML = '<div class="max-w-md mx-auto flex flex-col gap-3 pt-6 pb-8"><button type="button" class="self-start text-primary font-semibold">Close</button><h2 class="font-headline-sm text-headline-sm">Payment history</h2><div class="flex flex-col gap-3"></div></div>';
    document.body.appendChild(w);
    w.querySelector('button').onclick = () => w.remove();
    render(w.firstChild.lastChild, session.user.id);
  }

  const csv = rows => {
    const keys = [...new Set(rows.flatMap(Object.keys))];
    const cell = v => { let s = v == null ? '' : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    return '\ufeff' + [keys, ...rows.map(r => keys.map(k => r[k]))].map(r => r.map(cell).join(',')).join('\r\n');
  };

  async function backup(say) {
    await lib(CDN + 'jszip/3.10.1/jszip.min.js');
    const zip = new JSZip(), missed = [];
    const [u, k] = await Promise.all([sb.rpc('admin_user_list'), sb.rpc('admin_kyc_list')]);
    if (u.error || k.error) throw u.error || k.error;
    const c = await all(() => sb.from('contributions').select('*').order('submitted_at'));
    zip.file('users.csv', csv(u.data)); zip.file('id-records.csv', csv(k.data));
    zip.file('contributions.csv', csv(c)); zip.file('payment-history.csv', csv(await records()));
    const safe = s => String(s || 'member').replace(/[^\w.-]+/g, '_');
    const files = [];
    k.data.forEach(x => [['front', x.front_path], ['back', x.back_path]].forEach(([side, path]) => {
      if (path) files.push(['kyc-docs', path, 'ids/' + safe(x.full_name) + '-' + safe(x.id) + '-' + side + '-' + safe(path.split('/').pop())]);
    }));
    c.forEach(x => { if (x.receipt_path) files.push(['receipts', x.receipt_path, 'receipts/' + safe(x.receipt_path)]); });
    for (let i = 0; i < files.length; i++) {
      say('Collecting document ' + (i + 1) + ' of ' + files.length);
      const [bucket, path, name] = files[i];
      const r = await sb.storage.from(bucket).download(path);
      r.error ? missed.push(bucket + '/' + path) : zip.file(name, r.data);
    }
    if (missed.length) zip.file('missed-files.txt', missed.join('\n'));
    say('Making the ZIP file...');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
    a.download = 'frantech-backup-' + new Date().toISOString().slice(0, 10) + '.zip';
    a.click();
    say('Done. ' + (files.length - missed.length) + ' documents saved' + (missed.length ? ', ' + missed.length + ' could not be read.' : '.'));
  }
  return { render, open, backup };
})();
