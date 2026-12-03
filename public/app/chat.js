/* KING MD V4 Community — browser-side chat screen.
   Server routes live in server.js; this file only renders the app UI. */
(function () {
  'use strict';
  var EH = window.EH;
  if (!EH) return;
  var $ = EH.$, $$ = EH.$$, ic = EH.ic, esc = EH.esc;
  function stamp(value) {
    var d = new Date(value || Date.now());
    return isNaN(d.getTime()) ? '' : d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function renderMessage(m, me) {
    var own = !!(me && m.username === me);
    var avatar = m.photo ? '<img src="' + esc(m.photo) + '" alt="">' : esc(String(m.username || '?').slice(0, 1).toUpperCase());
    var verified = m.isVerified || m.isAdmin || m.isPremium ? '<span title="Verified" style="color:#60a5fa">✓</span>' : '';
    var reply = m.replyTo ? '<div class="cm-rp"><b>' + esc(m.replyTo.username || 'Reply') + '</b> ' + esc(m.replyTo.text || '') + '</div>' : '';
    var media = m.image ? '<img class="cm-img" src="' + esc(m.image) + '" alt="Community image" loading="lazy">' : '';
    if (m.sticker) media += '<img class="cm-stk" src="' + esc(m.sticker) + '" alt="Sticker" loading="lazy">';
    var body = m.text ? '<div class="cm-tx">' + esc(m.text) + '</div>' : '';
    var reactions = Array.isArray(m.reactions) && m.reactions.length ? '<div style="font-size:12px;margin-top:6px">' + m.reactions.map(function (r) { return '<span style="display:inline-block;padding:3px 7px;margin:2px;border-radius:12px;background:var(--fill)">' + esc(r.e || '❤️') + ' ' + esc(r.n || '') + '</span>'; }).join('') + '</div>' : '';
    var actions = '<div style="display:flex;gap:6px;margin-top:6px"><button class="ibtn sm tap" data-react="' + esc(m._id) + '" aria-label="Like">❤️</button>' + (own || (EH.user && EH.user.isAdmin) ? '<button class="ibtn sm tap" data-del="' + esc(m._id) + '" aria-label="Delete">✕</button>' : '') + '</div>';
    return '<article class="cm' + (own ? ' own' : '') + (m.pinned ? ' pin' : '') + '"><div class="cm-av">' + avatar + '</div><div class="cm-b' + (m.isAdmin ? ' gold' : '') + '"><div class="cm-meta"><b>' + esc(m.username || 'Member') + '</b>' + verified + (m.isAdmin ? '<small style="color:#fbbf24">ADMIN</small>' : '') + '<span class="t">' + stamp(m.createdAt) + (m.edited ? ' · edited' : '') + '</span></div>' + reply + media + body + reactions + actions + '</div></article>';
  }
  EH.screen('chat', { tab: true, mount: function (scr) {
    var frame = EH.frame(scr, { bar: 'push', title: 'Community', sub: 'Ask questions · get help · share tips', icon: 'chat', ia: '#ff2e93', ib: '#c026d3', acts: '<button class="ibtn tap" data-refresh aria-label="Refresh">' + ic('refresh') + '</button>' });
    var body = frame.body, alive = true, loading = false, poll = null;
    body.classList.add('chat-body');
    body.innerHTML = '<div class="chat-list" data-list><div class="empty"><div class="ei">' + ic('chat') + '</div><b>Loading community…</b></div></div><div class="chat-foot"><div class="chat-note" data-note hidden></div><form class="chat-in" data-form><textarea class="chat-ta" data-text rows="1" maxlength="1000" placeholder="' + (EH.user ? 'Ask the community…' : 'Sign in to send a message') + '"></textarea><button class="chat-send tap" type="submit" aria-label="Send" ' + (!EH.token ? 'disabled' : '') + '>' + ic('send') + '</button></form></div>';
    var list = $('[data-list]', body), input = $('[data-text]', body), form = $('[data-form]', body);
    function notice(text, bad) { var n = $('[data-note]', body); n.hidden = !text; n.textContent = text || ''; n.style.color = bad ? '#ef4444' : 'var(--t1)'; }
    function bindActions() {
      $$('[data-react]', list).forEach(function (b) { b.onclick = function () {
        if (!EH.token) return EH.login('Sign in to react to community messages.');
        b.disabled = true;
        EH.api('/api/community/react', { method: 'POST', body: { id: b.dataset.react, emoji: '❤️' } }).then(function (r) { if (!r.d || !r.d.success) EH.toast((r.d && r.d.error) || 'Reaction failed', 'er'); else load(true); });
      }; });
      $$('[data-del]', list).forEach(function (b) { b.onclick = function () {
        EH.confirm({ title: 'Delete message?', text: 'This message will be removed from the community.', ok: 'Delete', danger: true }).then(function (yes) {
          if (!yes) return;
          EH.api('/api/community/message/' + encodeURIComponent(b.dataset.del), { method: 'DELETE' }).then(function (r) { if (r.d && r.d.success) load(true); else EH.toast((r.d && r.d.error) || 'Could not delete message', 'er'); });
        });
      }; });
    }
    function load(quiet) {
      if (loading || !alive) return Promise.resolve(); loading = true;
      return EH.api('/api/community/messages?limit=40', { auth: false, timeout: 15000 }).then(function (r) {
        if (!alive) return;
        if (!r.ok || !r.d || !r.d.success) {
          if (!quiet) list.innerHTML = '<div class="empty"><div class="ei">' + ic('alert') + '</div><b>Could not load community messages</b><p>' + esc((r.d && r.d.error) || 'Please refresh and try again.') + '</p><button class="btn sm tap" data-retry>Retry</button></div>';
          var retry = $('[data-retry]', list); if (retry) retry.onclick = function () { load(false); }; return;
        }
        var messages = Array.isArray(r.d.messages) ? r.d.messages : [];
        var wasBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 100;
        list.innerHTML = '<div class="chat-start">Be kind and helpful. Ask anything about your bot.</div>' + (messages.length ? messages.map(function (m) { return renderMessage(m, EH.user && EH.user.username); }).join('') : '<div class="empty"><div class="ei">' + ic('chat') + '</div><b>No messages yet</b><p>Start the conversation with the community.</p></div>');
        if (wasBottom || !quiet) list.scrollTop = list.scrollHeight;
        bindActions();
      }).catch(function () {
        if (alive && !quiet) list.innerHTML = '<div class="empty"><b>Could not connect to the community.</b><p>Check the app connection and retry.</p><button class="btn sm tap" data-retry>Retry</button></div>';
        var retry = $('[data-retry]', list); if (retry) retry.onclick = function () { load(false); };
      }).then(function () { loading = false; });
    }
    form.onsubmit = function (e) {
      e.preventDefault(); if (!EH.token) return EH.login('Sign in to send a community message.');
      var text = input.value.trim(); if (!text) return;
      var send = $('[type=submit]', form); send.disabled = true;
      EH.api('/api/community/message', { method: 'POST', body: { text: text }, timeout: 15000 }).then(function (r) {
        if (r.d && r.d.success) { input.value = ''; input.style.height = '42px'; notice(''); load(false); }
        else notice((r.d && r.d.error) || 'Message could not be sent.', true);
      }).finally(function () { send.disabled = false; });
    };
    input.addEventListener('input', function () { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; });
    $('[data-refresh]', scr).onclick = function () { load(false); };
    load(false); poll = setInterval(function () { if (!document.hidden) load(true); }, 12000);
    return { destroy: function () { alive = false; if (poll) clearInterval(poll); } };
  } });
})();
