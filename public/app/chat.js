/* KING MD V4 Community screen — browser-side code only. */
(function () {
  'use strict';
  var EH = window.EH;
  if (!EH || !EH.screen) return;
  var $ = EH.$, $$ = EH.$$;
  function timeLabel(value) { try { return EH.ago ? EH.ago(value) : new Date(value).toLocaleString(); } catch (_) { return ''; } }
  function drawMessage(m) {
    var own = !!(EH.user && EH.user.username === m.username);
    var avatar = m.photo ? '<img src="' + EH.esc(m.photo) + '" alt="">' : EH.esc(String(m.username || '?').charAt(0).toUpperCase());
    var media = '';
    if (m.image) media += '<img class="cm-img" src="' + EH.esc(m.image) + '" alt="Community image" loading="lazy">';
    if (m.sticker) media += '<img class="cm-stk" src="' + EH.esc(m.sticker) + '" alt="Sticker" loading="lazy">';
    var reply = m.replyTo ? '<div class="cm-rp"><b>' + EH.esc(m.replyTo.username || 'Reply') + '</b> ' + EH.esc(m.replyTo.text || '') + '</div>' : '';
    var actions = EH.token ? '<div style="display:flex;gap:6px;margin-top:7px"><button class="ibtn sm tap" data-react="' + EH.esc(m._id) + '" aria-label="React">♥</button>' +
      ((own || (EH.user && EH.user.isAdmin)) ? '<button class="ibtn sm tap" data-delete="' + EH.esc(m._id) + '" aria-label="Delete">×</button>' : '') + '</div>' : '';
    return '<article class="cm' + (own ? ' own' : '') + (m.pinned ? ' pin' : '') + '"><div class="cm-av">' + avatar + '</div><div class="cm-b' + (m.isAdmin ? ' gold' : '') + '">' +
      '<div class="cm-meta"><b>' + EH.esc(m.username || 'Member') + '</b>' +
      (m.isVerified || m.isAdmin || m.isPremium ? '<span style="color:#60a5fa">✓</span>' : '') +
      (m.isAdmin ? '<small style="color:#fbbf24">ADMIN</small>' : '') +
      '<span class="t">' + EH.esc(timeLabel(m.createdAt)) + (m.edited ? ' · edited' : '') + '</span></div>' +
      reply + media + (m.text ? '<div class="cm-tx">' + EH.esc(m.text) + '</div>' : '') +
      (Array.isArray(m.reactions) && m.reactions.length ? '<div style="font-size:12px;margin-top:6px">' + m.reactions.map(function (r) {
        return '<span style="display:inline-block;padding:3px 7px;margin:2px;border-radius:12px;background:var(--fill)">' + EH.esc(r.e || '♥') + ' ' + EH.esc(r.n || '') + '</span>';
      }).join('') + '</div>' : '') + actions + '</div></article>';
  }
  EH.screen('chat', { tab: true, mount: function (scr) {
    var frame = EH.frame(scr, { bar: 'push', title: 'Community', sub: 'Ask questions · get help · share tips', icon: 'chat', ia: '#ff2e93', ib: '#c026d3',
      acts: '<button class="ibtn tap" data-refresh aria-label="Refresh">↻</button>' });
    var body = frame.body, alive = true, busy = false, poll = null;
    body.classList.add('chat-body');
    body.innerHTML = '<div class="chat-list" data-list><div class="empty"><b>Loading community…</b></div></div>' +
      '<div class="chat-foot"><div class="chat-note" data-note hidden></div><form class="chat-in" data-form>' +
      '<textarea class="chat-ta" data-text rows="1" maxlength="1000" placeholder="' + (EH.token ? 'Ask the community…' : 'Sign in to send a message') + '"></textarea>' +
      '<button class="chat-send tap" type="submit" aria-label="Send">➤</button></form></div>';
    var list = $('[data-list]', body), input = $('[data-text]', body), form = $('[data-form]', body);
    function note(message, bad) { var el = $('[data-note]', body); el.hidden = !message; el.textContent = message || ''; el.style.color = bad ? 'var(--er)' : 'var(--t1)'; }
    function bindActions() {
      $$('[data-react]', list).forEach(function (button) { button.onclick = function () {
        button.disabled = true;
        EH.api('/api/community/react', { method: 'POST', body: { id: button.dataset.react, emoji: '❤️' } }).then(function (r) {
          if (r.ok && r.d && r.d.success) load(true); else EH.toast((r.d && r.d.error) || 'Reaction failed', 'er');
        }).finally(function () { button.disabled = false; });
      }; });
      $$('[data-delete]', list).forEach(function (button) { button.onclick = function () {
        EH.confirm({ title: 'Delete message?', text: 'This message will be removed.', ok: 'Delete', danger: true }).then(function (yes) {
          if (!yes) return;
          EH.api('/api/community/message/' + encodeURIComponent(button.dataset.delete), { method: 'DELETE' }).then(function (r) {
            if (r.ok && r.d && r.d.success) load(true); else EH.toast((r.d && r.d.error) || 'Could not delete message', 'er');
          });
        });
      }; });
    }
    function load(quiet) {
      if (busy || !alive) return Promise.resolve();
      busy = true;
      return Promise.all([
        EH.api('/api/community/status', { auth: false, timeout: 15000 }),
        EH.api('/api/community/messages?limit=40', { auth: false, timeout: 15000 })
      ]).then(function (results) {
        if (!alive) return;
        var status = results[0], response = results[1];
        if (!status.ok || !status.d || !status.d.success) {
          if (!quiet) list.innerHTML = '<div class="empty"><b>Community service could not be reached.</b><p>' + EH.esc((status.d && status.d.error) || 'The Vercel API did not return a valid response.') + '</p><button class="btn sm tap" data-retry>Retry</button></div>';
          return;
        }
        if (!status.d.enabled) { list.innerHTML = '<div class="empty"><b>Community chat is disabled.</b></div>'; return; }
        if (!response.ok || !response.d || !response.d.success) {
          if (!quiet) list.innerHTML = '<div class="empty"><b>Failed to load community messages.</b><p>' + EH.esc((response.d && response.d.error) || 'The messages API did not return a valid response.') + '</p><button class="btn sm tap" data-retry>Retry</button></div>';
        } else {
          var messages = Array.isArray(response.d.messages) ? response.d.messages : [];
          var atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 100;
          list.innerHTML = '<div class="chat-start">Be kind and helpful. Ask anything about your bot.</div>' +
            (messages.length ? messages.map(drawMessage).join('') : '<div class="empty"><b>No messages yet</b><p>Start the conversation with the community.</p></div>');
          if (atBottom || !quiet) list.scrollTop = list.scrollHeight;
          bindActions();
        }
        var retry = $('[data-retry]', list); if (retry) retry.onclick = function () { load(false); };
      }).catch(function () {
        if (alive && !quiet) list.innerHTML = '<div class="empty"><b>Could not connect to the Vercel community API.</b><p>Refresh and try again.</p><button class="btn sm tap" data-retry>Retry</button></div>';
        var retry = $('[data-retry]', list); if (retry) retry.onclick = function () { load(false); };
      }).finally(function () { busy = false; });
    }
    form.onsubmit = function (event) {
      event.preventDefault();
      if (!EH.token) return EH.login('Sign in to send a community message.');
      var message = input.value.trim(); if (!message) return;
      var send = $('[type=submit]', form); send.disabled = true;
      EH.api('/api/community/message', { method: 'POST', body: { text: message }, timeout: 15000 }).then(function (r) {
        if (r.ok && r.d && r.d.success) { input.value = ''; input.style.height = ''; note(''); load(false); }
        else note((r.d && r.d.error) || 'Your message could not be sent.', true);
      }).finally(function () { send.disabled = false; });
    };
    input.addEventListener('input', function () { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; });
    $('[data-refresh]', scr).onclick = function () { load(false); };
    load(false);
    poll = setInterval(function () { if (!document.hidden) load(true); }, 12000);
    return { destroy: function () { alive = false; if (poll) clearInterval(poll); } };
  } });
})();
