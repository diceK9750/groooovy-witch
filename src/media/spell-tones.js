// Small, original sampled instruments. Pre-render once, never allocate an
// oscillator graph on a kill. One voice per motif, including its echoes.
const hz = 24000, tau = Math.PI*2;
const pitch = n => 440*2**((n-69)/12);
const motifs = {
  noMiss:   [76,83,88],      // high bell, open fifth
  noDamage: [71,67,76],      // low answering glass
  rank:     [64,68,71,76],   // rising brass
  quick:    [88,83,80,95],   // syncopated plucks
  eneMax:   [68,71,80,83],   // tremolo celesta
};

export function spellTones(context, queue) {
  const tones = new Map();
  function render(name,seconds,write) {
    const buffer = context.createBuffer(1,Math.ceil(seconds*hz),hz);
    const pcm = buffer.getChannelData(0);
    function note(start,length,frequency,volume,sweep=0,metal=0) {
      const index = Math.floor(start*hz);
      for (let i=0;i<length*hz && index+i<pcm.length;i++) {
        const t = i/hz, u = t/length;
        const phase = tau*(frequency*t+sweep*(1-Math.exp(-t*19))/19);
        const env = Math.min(1,t*190)*(1-u)**2;
        pcm[index+i] += volume*env*(Math.sin(phase)+.25*Math.sin(phase*2)+
          metal*Math.sin(phase*3.006)*Math.exp(-t*14));
      }
    }
    const fill = () => {
      write(note,pcm);
      for (let i=0;i<pcm.length;i++) pcm[i] = Math.tanh(pcm[i]*1.3);
    };
    if (queue) queue.set(name, fill);
    else fill();
    tones.set(name,buffer);
  }
  for (const [kind,notes] of Object.entries(motifs)) {
    render(kind,.56,note=>{
      const step = kind==='quick' ? .042 : kind==='rank' ? .082 : .071;
      notes.forEach((n,i)=>{
        const f = pitch(n);
        note(i*step,.257,f,.46,kind==='quick'?100:0,.43);
        note(i*step+.068,.205,f/2,.19,0,.1);
        if (kind==='rank') note(i*step,.18,f*.5,.2);
        if (kind==='eneMax') note(i*step,.257,f+9,.23);
      });
    });
  }
  for (let j=0;j<5;j++) {
    render('wave'+j,j===4?1.09:.62,(note,pcm)=>{
      const root = [40,47,52,56,64][j];
      note(0,.42,pitch(28),.84,155-j*11);
      note(.016,.41,pitch(root),.51,65,.32);
      note(.058,.38,pitch(root+12),.34,-54,.15);
      const chord = [64,71,76,80,83,88,92];
      for (let k=0;k<7;k++) {
        const f = pitch(chord[(k+2*j)%7]);
        note(.041+k*.055,j===4 ? .61 : .23,f,.35,0,.33);
        note(.124+k*.055,j===4 ? .55 : .156,f*1.005,.13);
      }
      let seed=127+j, low=0;
      for (let i=0;i<hz*.49;i++) {
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        low += .24*(seed/2147483648-1-low);
        const t = i/hz;
        pcm[i] += low*.75*Math.min(1,t*70)*Math.exp(-t*8)*(1-t/.49);
      }
    });
  }
  // Short falling glass overtone for the rear bolt. Reuse one buffer per context.
  render('iceBolt', .145, note => {
    note(0, .12, pitch(75), .48, 380, .26);
    note(.012, .13, pitch(87), .23, 115, .33);
    note(.004, .08, pitch(63), .28, 96);
  });
  return tones;
}
