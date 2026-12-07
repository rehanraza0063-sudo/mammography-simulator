/* Save system: LocalStorage, auto + manual save, settings persistence */
window.MS = window.MS || {};
(function(){
  const KEY = 'mammoSim.save.v1';
  const SKEY = 'mammoSim.settings.v1';
  const defaultSettings = () => ({ master:0.8, music:0.5, sfx:0.8, voice:1, mute:false, voiceLang:'hinglish', subtitles:true, speed:1,
    practice:false, showHints:true });
  const fresh = (name, avatar) => ({
    v:1, name:name||'Engineer', avatar:avatar||0, xp:0, level:1, completedLevels:[], unlocked:1,
    counters:{}, flags:{}, tools:MS.DATA.startTools.slice(), rooms:{}, visited:{},
    experiments:{}, missions:{}, achievements:{}, certs:[], history:[], quiz:{answered:0,correct:0,best:{}},
    exam:{best:0, attempts:0, passed:false}, maintLog:[], faults:[], reports:[],
    inventory:MS.DATA.inventory.map(i=>({id:i.id,stock:i.stock})),
    calib:MS.DATA.calibration.map((c,i)=>({id:c.id,last:Date.now()-86400000*(60+i*90)})),
    downtime:[ {m:'Jul',h:3},{m:'Aug',h:0},{m:'Sep',h:6},{m:'Oct',h:1},{m:'Nov',h:2},{m:'Dec',h:0} ],
    created:Date.now(), saved:Date.now(), room:'dept', px:300
  });
  const Save = {
    data:null, settings:null,
    loadSettings(){ try{ this.settings = Object.assign(defaultSettings(), JSON.parse(localStorage.getItem(SKEY)||'{}')); }catch(e){ this.settings = defaultSettings(); } return this.settings; },
    saveSettings(){ try{ localStorage.setItem(SKEY, JSON.stringify(this.settings)); }catch(e){} },
    exists(){ try{ return !!localStorage.getItem(KEY); }catch(e){ return false; } },
    newGame(name, avatar){ this.data = fresh(name, avatar); this.save(true); return this.data; },
    load(){ try{ const d = JSON.parse(localStorage.getItem(KEY)); if(!d) return null; this.data = Object.assign(fresh(), d); return this.data; }catch(e){ return null; } },
    save(silent){ if(!this.data) return false; this.data.saved = Date.now();
      try{ localStorage.setItem(KEY, JSON.stringify(this.data)); if(!silent && MS.UI) MS.UI.toast('Game saved'); return true; }
      catch(e){ if(MS.UI) MS.UI.toast('Could not save (storage unavailable)'); return false; } },
    reset(){ try{ localStorage.removeItem(KEY); }catch(e){} this.data = null; },
    // counters
    count(key, n){ const c = this.data.counters; c[key] = (c[key]||0) + (n==null?1:n); return c[key]; },
    get(key){ return (this.data.counters[key]||0); }
  };
  MS.Save = Save;
})();
