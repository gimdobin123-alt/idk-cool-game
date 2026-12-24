
// ===== 장애물 공통 매니저 (등록 · 0.5초 틱 실행 · 업데이트 · 정리) =====
(function () {
  const registry = new Map();
  const enabledIds = new Set();
  const active = [];

  const ObstacleManager = {
    register(def) {
      if (!def || !def.id) return;
      registry.set(def.id, def);
    },

    enable(id, isEnabled = true) {
      if (isEnabled) enabledIds.add(id);
      else enabledIds.delete(id);
    },

    isEnabled(id) {
      return enabledIds.has(id);
    },

    spawn(scene, id, options = {}) {
      const def = registry.get(id);
      if (!def || typeof def.create !== 'function') return null;
      const instance = def.create(scene, options);
      if (instance) {
        instance.id = id;
        active.push(instance);
      }
      return instance;
    },

    onAttackTick(scene, context) {
      enabledIds.forEach((id) => {
        const def = registry.get(id);
        if (def && typeof def.onAttackTick === 'function') {
          def.onAttackTick(scene, context);
        }
      });
    },

    update(scene, dt, time) {
      for (let i = active.length - 1; i >= 0; i--) {
        const inst = active[i];
        if (!inst || inst.done) {
          if (inst && typeof inst.destroy === 'function') inst.destroy();
          active.splice(i, 1);
          continue;
        }
        inst.update(scene, dt, time);
        if (inst.done) {
          if (typeof inst.destroy === 'function') inst.destroy();
          active.splice(i, 1);
        }
      }
    },

    getActive(id = null) {
      if (!id) return active;
      return active.filter((inst) => inst.id === id);
    },

    getActiveCount(id = null) {
      if (!id) return active.length;
      let count = 0;
      for (let i = 0; i < active.length; i++) {
        if (active[i].id === id) count++;
      }
      return count;
    },

    clearAll() {
      for (let i = 0; i < active.length; i++) {
        if (active[i] && typeof active[i].destroy === 'function') {
          active[i].destroy();
        }
      }
      active.length = 0;
    }
  };

  window.ObstacleManager = ObstacleManager;
})();
