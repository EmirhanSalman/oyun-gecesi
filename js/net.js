'use strict';
/* =========================================================
   Ağ katmanı — oda durumu + oyuncu kayıtları
   - rooms   : { code, state(jsonb), rev }   → SADECE yönetici yazar
   - players : { room, id, name, data(jsonb) } → herkes SADECE kendi satırını yazar
   İki arka uç aynı arayüzü sunar:
     • Supabase (gerçek kullanım, js/config.js doluysa)
     • Yerel (aynı tarayıcıdaki sekmeler; test ve internetsiz deneme için)
   ========================================================= */
const CODECH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint32Array(4))].map(x => CODECH[x % CODECH.length]).join('');
const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

const NET_MODE = (() => {
  const q = new URLSearchParams(location.search);
  if (q.has('yerel')) return 'local';
  const c = window.OG_CONFIG || {};
  return c.supabaseUrl && c.supabaseKey ? 'supabase' : 'local';
})();
// Her sekme ayrı oyuncu: yerel modda ya da ?sekme ile (tek bilgisayarda deneme için)
const PER_TAB = NET_MODE === 'local' || new URLSearchParams(location.search).has('sekme');

/* Oyuncu kimliği: telefonda kalıcı. Yerel modda her sekme ayrı oyuncu olsun diye sekmeye özel. */
function myId() {
  const S = PER_TAB ? sessionStorage : localStorage;
  let id = S.getItem('og:pid');
  if (!id) { id = 'p' + [...crypto.getRandomValues(new Uint32Array(2))].map(x => x.toString(36)).join(''); S.setItem('og:pid', id); }
  return id;
}

/* ---------------- Yerel arka uç ---------------- */
const LocalNet = {
  bc: typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('og-local') : null,
  key: (c, k) => 'ogl:' + k + ':' + c,
  read(c, k, d) { try { return JSON.parse(localStorage.getItem(this.key(c, k))) || d; } catch (e) { return d; } },
  write(c, k, v) { localStorage.setItem(this.key(c, k), JSON.stringify(v)); if (this.bc) this.bc.postMessage(c); },
  players(code) {
    const pre = 'ogl:p:';
    return Object.keys(localStorage).filter(k => k.startsWith(pre) && k.endsWith(':' + code)).map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }).filter(Boolean);
  },
  async exists(code) { return !!this.read(code, 'room', null); },
  async create(code, state) {
    if (this.read(code, 'room', null)) return false;
    this.write(code, 'room', { state, rev: 1 }); return true;
  },
  connect(code, me, onChange) {
    const L = this;
    const pull = () => {
      const r = L.read(code, 'room', null);
      onChange(r, L.players(code));
    };
    const h = e => { if (e.data === code) pull(); };
    const hs = e => { if (e.key && e.key.endsWith(':' + code)) pull(); };
    if (L.bc) L.bc.addEventListener('message', h);
    window.addEventListener('storage', hs);
    // çevrimiçi bilgisi: her sekme kendi zaman damgasını yazar
    const beat = () => { const on = L.read(code, 'on', {}); on[me] = Date.now(); localStorage.setItem(L.key(code, 'on'), JSON.stringify(on)); };
    beat(); const hb = setInterval(beat, 4000);
    setTimeout(pull, 0);
    return {
      online: () => { const on = L.read(code, 'on', {}); const now = Date.now(); return new Set(Object.keys(on).filter(k => now - on[k] < 12000)); },
      async setState(state, rev) {
        const r = L.read(code, 'room', null);
        if (!r || r.rev !== rev) return false;
        L.write(code, 'room', { state, rev: rev + 1 }); setTimeout(pull, 0); return true;
      },
      async upsertMe(name, data) {
        const old = L.read(code, 'p:' + me, null); // her oyuncu ayrı anahtar: sekmeler birbirinin yazdığını ezmesin
        L.write(code, 'p:' + me, { id: me, name, data, t: (old && old.t) || Date.now() }); setTimeout(pull, 0); return true;
      },
      async removePlayer(id) { localStorage.removeItem(L.key(code, 'p:' + id)); if (L.bc) L.bc.postMessage(code); setTimeout(pull, 0); },
      refresh: pull,
      close: () => { if (L.bc) L.bc.removeEventListener('message', h); window.removeEventListener('storage', hs); clearInterval(hb); },
    };
  },
};

/* ---------------- Supabase arka ucu ---------------- */
const SupaNet = {
  _c: null,
  client() {
    if (!this._c) {
      if (!window.supabase) throw new Error('Supabase kütüphanesi yüklenemedi');
      this._c = window.supabase.createClient(OG_CONFIG.supabaseUrl, OG_CONFIG.supabaseKey, { auth: { persistSession: false } });
    }
    return this._c;
  },
  players(code) {
    const pre = 'ogl:p:';
    return Object.keys(localStorage).filter(k => k.startsWith(pre) && k.endsWith(':' + code)).map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }).filter(Boolean);
  },
  async exists(code) {
    const { data, error } = await this.client().from('rooms').select('code').eq('code', code).maybeSingle();
    if (error) throw error; return !!data;
  },
  async create(code, state) {
    const { error } = await this.client().from('rooms').insert({ code, state, rev: 1 });
    if (error) { if (error.code === '23505') return false; throw error; }
    return true;
  },
  connect(code, me, onChange) {
    const sb = this.client();
    let room = null, pl = {}, online = new Set(), alive = true;
    const emit = () => { if (alive) onChange(room, Object.values(pl)); };
    const pull = async () => {
      const [r, p] = await Promise.all([
        sb.from('rooms').select('state,rev').eq('code', code).maybeSingle(),
        sb.from('players').select('id,name,data,joined_at').eq('room', code),
      ]);
      if (r.error || p.error) { toast('Bağlantı sorunu, tekrar deneniyor…'); return; }
      room = r.data; pl = {};
      (p.data || []).forEach(x => { pl[x.id] = { id: x.id, name: x.name, data: x.data || {}, t: Date.parse(x.joined_at) }; });
      emit();
    };
    const ch = sb.channel('room:' + code, { config: { presence: { key: me } } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: 'code=eq.' + code }, ({ eventType, new: n }) => {
        if (eventType === 'DELETE') room = null;
        else if (!room || n.rev >= room.rev) room = { state: n.state, rev: n.rev };
        emit();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: 'room=eq.' + code }, ({ eventType, new: n, old: o }) => {
        if (eventType === 'DELETE') { if (o && o.id) delete pl[o.id]; else return pull(); }
        else pl[n.id] = { id: n.id, name: n.name, data: n.data || {}, t: Date.parse(n.joined_at) };
        emit();
      })
      .on('presence', { event: 'sync' }, () => { online = new Set(Object.keys(ch.presenceState())); emit(); })
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') { await ch.track({ at: Date.now() }); pull(); }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') toast('Canlı bağlantı koptu, yeniden bağlanıyor…');
      });
    // Telefon uykudan dönünce kaçırılan değişiklikleri al
    const vis = () => { if (document.visibilityState === 'visible') pull(); };
    document.addEventListener('visibilitychange', vis);
    // Silinen oyuncular filtreli kanaldan gelmez; arada bir tam yenile
    const iv = setInterval(pull, 15000);
    return {
      online: () => online,
      async setState(state, rev) {
        const { data, error } = await sb.from('rooms').update({ state, rev: rev + 1, updated_at: new Date().toISOString() })
          .eq('code', code).eq('rev', rev).select('rev');
        if (error) { toast('Kaydedilemedi: ' + error.message); return false; }
        if (!data || !data.length) { pull(); return false; }
        room = { state, rev: rev + 1 }; emit();
        return true;
      },
      async upsertMe(name, data) {
        const { error } = await sb.from('players').upsert({ room: code, id: me, name, data });
        if (error) { toast('Kaydedilemedi: ' + error.message); return false; }
        // Canlı kanal henüz bağlanmamış olabilir: kendi kaydımızı hemen yansıt
        pl[me] = { id: me, name, data: data || {}, t: (pl[me] && pl[me].t) || Date.now() }; emit();
        return true;
      },
      async removePlayer(id) { await sb.from('players').delete().eq('room', code).eq('id', id); pull(); },
      refresh: pull,
      close() { alive = false; clearInterval(iv); document.removeEventListener('visibilitychange', vis); sb.removeChannel(ch); },
    };
  },
};

const Net = NET_MODE === 'supabase' ? SupaNet : LocalNet;
