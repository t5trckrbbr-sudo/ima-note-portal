import {sourceRows} from './agenda-source.js';

// Editorial illustrations of the two crisis types in the original proposal (slide 11).
const rhino = `<svg viewBox="0 0 400 164" aria-hidden="true">
  <path fill="#fff0d6" d="M0 0h400v164H0z"/>
  <circle fill="#f9b454" cx="287" cy="69" r="56"/>
  <path fill="#f5d3a3" d="M0 64l36 12 48-4 82 29 82-6 91-29 61-5v90H0z"/>
  <path fill="#edb57c" d="M0 84l30-4 57 13 48-4 49 19 63-2 51-16 50 3 52-18v85H0z"/>
  <path fill="#c4794b" d="M0 110q62-11 124 3t133 1l143-17v67H0z"/>
  <g fill="#955633">
    <path d="M35 111l1-27-13-13 4-1 10 9 3-19 3 2-2 16 12-10 5 1-18 14v27z"/>
    <path d="M17 68q0-7 12-6 0-6 18-6 20 0 21 6 14 1 9 6-15 3-34-1-11 6-28 5-19 0-16-4z"/>
  </g>
  <path fill="#804a38" d="M0 144q98-20 205-12t195-18v50H0z"/>
  <ellipse fill="#573734" cx="197" cy="139" rx="127" ry="6"/>
  <g fill="#233951">
    <path d="M116 93l10 28-6 15h30l-6-7-1-24 10-21zm85 3 7 39h27l-7-8-2-36z"/>
    <path d="M95 59Q75 65 77 91L70 102l2 13 8-10 2-17q2-20 14-22z"/>
  </g>
  <path fill="#596e82" d="M85 72Q89 43 124 42q17 0 39 5 28-19 58-12l28 15 23 23-13 35-14 2 2 18 6 11h-30l-7-20-7-11q-37 13-79 0l-12 10-9 14 5 8H83l1-13 11-23Q81 91 85 72"/>
  <path fill="#8696a2" d="M86 69q7-26 39-27l38 5q29-18 58-12l28 15-36-6-40 11-31 6-29-10z"/>
  <path fill="#374d64" d="M89 93l17 9-20 28-2-3 11-23zM116 73q28 11 19 30l-5 5-12 10 9-22zM130 108l13-14q29 12 66-3l8 28-8-11q-38 13-79 0M190 50l-10 23 10 30-16-27zM234 50l-13 30 26 48-2-18 14-2 7-21z"/>
  <path fill="#5c7185" d="M238 49l18-10 16 10 22 31 25 7 12 18-6 14-27 5-36-18-18-1-15-31z"/>
  <path fill="#263c54" d="M232 68l11 25 27 8 22 16 31-3 7-5-5 10-27 5-36-18-18-1-15-31zM256 51q-18-11-9-27 16 4 15 25zM268 53q-2-18 14-23 3 14-14 23z"/>
  <path fill="#9ba7af" d="M239 51l17-12 16 10 23 31 24 7-26 1-17-20-15-15z"/>
  <path fill="#fdf6e4" d="M286 78q9-3 14-16l1 20zM302 85q25-5 44-35-5 29-22 46z"/>
  <path fill="#c5b59f" d="M302 85q25-5 44-35-15 28-32 39zM286 78l14-16-6 18z"/>
  <path fill="#1b3046" d="M264 78l14 3-5 5zM315 99q10-7 9 2l-6 3z"/>
  <circle cx="273" cy="82" r="1.4" fill="white"/>
  <path fill="#dc9457" d="M13 150l-3-17 9 12 2-21 4 19 10-7-7 14zm341-17-6-18 10 12 5-22 1 21 15-9-11 16z"/>
</svg>`;

const swan = `<svg viewBox="0 0 400 164" aria-hidden="true">
  <path fill="#dff2ff" d="M0 0h400v164H0z"/>
  <circle cx="124" cy="69" r="56" fill="#fffdf2"/>
  <path fill="#aacedf" d="M0 44l93 43 59-14 53 10 62-27 33 1 49-21 51 17v65H0z"/>
  <path fill="#689abb" d="M0 57l54 13 57 26 70-11 53 11 72-17 60-20 34-3v55H0z"/>
  <path fill="#82c8d9" d="M0 98h400v66H0z"/>
  <path fill="#bcf2f5" d="M45 103h137l-87 3zm18 8h93l-79 3zm-33 13h85l-59 3zm241-17h103l-54 3zM79 147h256l-109 5z"/>
  <path fill="#4789a6" d="M82 129q94-12 247-6l-30 5 26 2-63 4 14 5-133-3 21-3zM93 141h134l-53 3zm144 13h75l-66 2z"/>
  <path fill="#102948" d="M110 40q6-15 28-14c44-1 52 29 21 58-14 13-8 24 8 20l33-11 85-6 32 24-26 8q-24 10-89 10c-86 0-87-22-55-55 29-31-2-43-16-34-7 5-15 5-21 0"/>
  <path fill="#274768" d="M131 40c19-10 46 6 15 36q-21 22-14 34-17-10 13-39c29-30-3-35-14-31M128 28c44-3 55 27 25 57q-17 17-1 22-9-7 7-23c31-29 23-59-21-58z"/>
  <path fill="#ec663b" d="M110 39l11 5-26 10-6-3z"/>
  <path fill="#fff" d="M104 42l3-2 9 6-4 1z"/>
  <circle fill="#f9bd5d" cx="122" cy="35" r="2"/>
  <path fill="#122945" d="M157 108q18-30 65-36 29-5 40-19 1 15-14 24 21-3 39-17 0 14-12 24 28-3 43-19 2 19-13 30l25-3-24 21-65 11z"/>
  <path fill="#34567d" d="M175 100q43-10 75-36-19 24-46 32 48-14 77-28-23 24-69 33 63-9 93-25-14 20-70 29l65-6q-64 25-125 1"/>
  <path fill="#172e50" d="M163 106q35-28 85-33l-22 15 32-6-30 17 55-8q-43 25-120 15"/>
  <path fill="#3d6285" d="M161 108q23-28 73-33l-44 18 42-5-41 14 65-6q-48 16-95 12"/>
  <path stroke="#e1f8fc" stroke-width="2" d="M64 128h129m46 2h87m-194 10h117m-165-4h43m172 5h39"/>
  <path fill="#285a73" d="M0 164v-55l14 36-1-68 7 66 18-39-13 49 30-21-21 32zm400 0v-49l-16 32 8-67-16 63-15-42 8 45-33-26 25 44z"/>
</svg>`;

function governance() {
  const s = sourceRows(10);
  const [why, reason1, reason2, detail1, detail2, solution, step1, action1, step2, ...actions] = s[10];
  const animal = (art, name, action, context = '') => `<figure>
    ${art}
    <figcaption>${name.join(' ')}${context}</figcaption>
    <b>${action[0]}</b><p>${action.slice(1).join('<br>')}</p>
  </figure>`;
  return `<h3>${s[2][0]}</h3>
  <div class="agc-pair">
    ${animal(rhino, s[3], s[7], `<span>${s[9][0]}　${s[5].join(' ')}</span>`)}
    ${animal(swan, s[4], s[6])}
  </div>
  <div class="agc-lines">
    <div><b>${why}</b><span><strong>${reason1}</strong><br><strong>${reason2}</strong><br>${detail1}<br>${detail2}</span></div>
    <div><b>${solution}</b><span><strong>${step1}</strong><br>${action1}<br><strong>${step2}</strong><br>${actions.join('<br>')}</span></div>
  </div>`;
}

function warnings() {
  const s = sourceRows(9);
  const [usual, cycle, arrears, divider, future, ...risks] = s[13];
  return `<figure class="agc-signal">
    <figcaption>${s[9][0]}</figcaption>
    <svg viewBox="0 0 720 132" aria-hidden="true">
      <path d="M0 29h720M0 66h720M0 103h720" fill="none" stroke="#d2e0eb"/>
      <path d="M360 0v132" stroke="#df752c" stroke-width="2" stroke-dasharray="5 6"/>
      <path d="M0 104l15-4 17 7 10-9 18 8 20-6 12 6 17-9 11 4 14-6 10 5 22-4 10 6 15-4 22 9 19-12 18 6 25-9 17 8 17-3 16 8 19-6 16-3 12-25 12 7 14-30 10 10 16-30 12 21 16-16 18 29 8-4 17-38 13 6 9-15 18 19 7-5 16 24 12-11 15 9 16-24 15 23 12-13 14 18 12-6 20 14 18-19 16 15 11-7 1 3" fill="none" stroke="#1966bf" stroke-width="3" stroke-linejoin="round"/>
      <g fill="#008678"><circle cx="120" cy="101" r="30" opacity=".09"/><circle cx="120" cy="101" r="18" opacity=".2"/><circle cx="120" cy="101" r="8" stroke="#fff" stroke-width="3"/></g>
      <circle cx="360" cy="96" r="8" fill="#df752c" stroke="white" stroke-width="3"/>
      <circle cx="601" cy="23" r="8" fill="#1966bf" stroke="white" stroke-width="3"/>
    </svg>
    <div><b>${s[10][0]}</b><b>${s[12][0]}</b><b>${s[6][0]}</b></div>
  </figure>
  <div class="agc-lines">
    <div><b>${usual}</b><span>${cycle}　${arrears}</span></div>
    <small>${divider}</small>
    <div><b>${future}</b><span>${risks.join('　')}</span></div>
  </div>
  <h3>${s[2].join(' ')}</h3>
  <div class="ag-grid ag-flow">
    ${[3,4,5].map(i => `<div><b>${s[i].join(' ')}</b><p>${s[i+12].join('<br>')}</p></div>`).join('')}
  </div>
  <div class="ag-point">${s[18].join('<br>')}</div>
  <h3>${s[8].join(' ')}</h3>
  <div class="agc-lines">
    <div><b>${s[21][0]}</b><span><strong>${s[7][0]}</strong><br>${s[7].slice(1).join('<br>')}</span></div>
  </div>`;
}
export function crisisFigure(n) {
  return n === 9 ? warnings() : governance();
}
