window.Game = window.Game || {};

window.Game.Audio = (function() {
  var ctx = null;
  var ready = false;

  function getCtx() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch(e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    return ctx;
  }

  // Create a simple one-shot oscillator sound
  // freqStart, freqEnd: Hz  |  dur: seconds  |  type: oscillator type
  // gainVal: peak gain
  function playTone(freqStart, freqEnd, dur, type, gainVal) {
    var ac = getCtx();
    if (!ac) return;
    gainVal = gainVal || 0.3;

    var osc  = ac.createOscillator();
    var gain = ac.createGain();

    osc.type = type || 'square';
    osc.connect(gain);
    gain.connect(ac.destination);

    var now = ac.currentTime;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
    }

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  // Play multiple sequential tones (arpeggio)
  function playArpeggio(notes, dur, type) {
    var ac = getCtx();
    if (!ac) return;
    var now = ac.currentTime;
    notes.forEach(function(freq, i) {
      var osc  = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'sine';
      osc.connect(gain);
      gain.connect(ac.destination);
      var t = now + i * dur;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    });
  }

  return {
    // Must call on first user interaction to unlock AudioContext
    unlock: function() {
      getCtx();
    },

    jump: function() {
      playTone(200, 400, 0.08, 'square', 0.25);
    },

    coin: function() {
      var ac = getCtx();
      if (!ac) return;
      var now = ac.currentTime;
      // Two-tone beep
      [{ f: 880, t: 0 }, { f: 1100, t: 0.06 }].forEach(function(n) {
        var osc  = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = 'sine';
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.2, now + n.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + 0.06);
        osc.start(now + n.t);
        osc.stop(now + n.t + 0.07);
      });
    },

    stomp: function() {
      playTone(150, 80, 0.1, 'triangle', 0.4);
    },

    death: function() {
      playTone(400, 100, 0.4, 'sawtooth', 0.3);
    },

    levelComplete: function() {
      // C4 E4 G4 C5 ascending
      playArpeggio([261, 330, 392, 523], 0.08, 'sine');
    },

    hitWall: function() {
      playTone(120, 90, 0.06, 'triangle', 0.2);
    },
  };
})();
