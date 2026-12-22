/* ============================================================
   AVISOS DEL VERSÍCULO DEL DÍA
   - Punto rojo en «Inicio» y etiqueta «Nuevo» mientras no se lea.
   - Insignia en el ícono de la app instalada (Badging API, donde
     el sistema la admite).
   - Recordatorio opcional: notificación diaria mediante
     sincronización periódica (Chrome/Android con la app instalada).
   El aviso se borra al abrir, escuchar o compartir el versículo.
   ============================================================ */
(function (MB) {
  'use strict';
  const St = MB.Store;
  const today = () => MB.Plan.iso(new Date());
  const Notify = {
    unread: () => St.kv('votdSeen') !== today(),
    markRead() { if (Notify.unread()) { St.setKv('votdSeen', today()); Notify.refresh(); } },
    refresh() {
      const u = Notify.unread();
      document.querySelectorAll('[data-nav="inicio"]').forEach(a => a.classList.toggle('dot', u));
      const nb = document.querySelector('[data-votd-new]'); if (nb) nb.hidden = !u;
      try {
        if (u && navigator.setAppBadge) navigator.setAppBadge(1).catch(() => {});
        else if (!u && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
      } catch (e) {}
    },
    /** Estado del recordatorio diario */
    canRemind: () => 'Notification' in window && 'serviceWorker' in navigator && /^https:$|^http:$/.test(location.protocol) && window.top === window,
    async enableReminder() {
      if (!Notify.canRemind()) return { ok: false, msg: 'Los recordatorios funcionan con la app instalada desde su dirección web.' };
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, msg: 'No se concedió el permiso de notificaciones.' };
      const reg = await navigator.serviceWorker.ready;
      let periodic = false;
      try {
        if ('periodicSync' in reg) { await reg.periodicSync.register('votd', { minInterval: 12 * 3600e3 }); periodic = true; }
      } catch (e) {}
      return { ok: true, periodic, msg: periodic ? 'Recordatorio diario activado.' : 'Notificaciones activadas. Este dispositivo no permite avisos en segundo plano; verás el aviso al abrir la app.' };
    },
    async disableReminder() {
      try { const reg = await navigator.serviceWorker.ready; if ('periodicSync' in reg) await reg.periodicSync.unregister('votd'); } catch (e) {}
    },
    start() {
      Notify.refresh();
      // Si cambia el día con la app abierta, el aviso vuelve a aparecer
      let day = today();
      setInterval(() => { if (today() !== day) { day = today(); Notify.refresh(); } }, 60e3);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) Notify.refresh(); });
    }
  };
  MB.Notify = Notify;
})(globalThis.MB);
