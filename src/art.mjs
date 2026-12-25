const line = {
    book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
    map: "M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15M15 6v15",
    pin: "M19 10q0 4-7 12Q5 14 5 10a7 7 0 1 1 14 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    menu: "M3 5h18M3 12h18M3 19h18",
    chart: "M4 19v-6h3v6zM11 19V5h3v14zM18 19V9h3v10z",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
    heart: "M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13Z",
};
export const icon = (key) =>
    `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${line[key]}"/></svg>`;
const drawings = {
    donut: `<g transform="rotate(-13 32 32)"><path fill="#eab36f" d="M5 30C5 5 58 5 59 30v6C58 59 6 59 5 36Z"/><path d="M6 37q22 14 52-1" stroke="#ffda97" stroke-width="3"/><path fill="#935537" d="M5 28C5 6 58 6 59 28q-2 8-9 5t-8 3-10 0-11-1-8-2-8-5Z"/><path d="M16 23q4-5 14-5" stroke="#ecac79" stroke-width="3"/></g>`,
    pin: `<ellipse cx="32" cy="55" rx="19" ry="4" fill="#a8ba94" stroke="none"/><path fill="#df8e74" d="M32 56Q12 36 12 24a20 20 0 0 1 40 0Q52 36 32 56Z"/><circle cx="32" cy="24" r="8" fill="#fff4d9"/><path stroke="#ffcfab" d="M19 20q2-7 10-9"/>`,
    star: `<path fill="#f7bf56" d="M29 8q3-6 6 0l7 14 15 2q6 1 1 6L47 41l3 15q1 5-5 2L32 51l-14 7q-5 2-4-3l3-15L6 30q-5-5 2-6l14-2Z"/><path d="M22 28h5l5-11" stroke="#fff1ae" stroke-width="4"/>`,
    coin: `<g fill="#efb24f"><rect x="4" y="46" width="33" height="9" rx="4"/><rect x="4" y="37" width="33" height="9" rx="4"/><ellipse cx="20" cy="37" rx="16" ry="4" fill="#ffda87"/><circle cx="39" cy="30" r="21"/><circle fill="#ffd781" cx="39" cy="30" r="16"/></g><path d="M45 23q-10-5-11 2c-1 6 12 3 11 10q-1 6-12 2M39 18v23"/>`,
    trophy: `<path fill="#ffc961" d="M25 42h14v9l8 4v4H17v-4l8-4Z"/><path stroke-width="5" stroke="#bd7b30" d="M14 16H5q0 20 20 19M50 16h9q0 20-20 19"/><path fill="#ffd478" d="M13 8h38q0 34-19 36Q13 42 13 8Z"/><path fill="#fff8de" d="m32 14 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>`,
    box: `<path fill="#f2bcac" d="m12 32-5-20 40-6 10 21-6 23-34 7-9-15Z"/><path fill="#ffebcb" d="m8 42 8-12 41-3-7 12Z"/><path fill="#fbd1bb" d="M8 42l42-3 7-12v20l-7 9-42 3Z"/><path d="M50 39v17M24 41q4 7 10-1"/>`,
};
export const art = (key) =>
    `<svg aria-hidden="true" class="art ${key}" viewBox="0 0 64 64" fill="none" stroke="#523326" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6">${drawings[key]}</svg>`;
export const doodles = `<svg class="doodles" aria-hidden="true" viewBox="0 0 520 410">
    <defs><path id="shine" d="M0-22Q3-3 16 0Q3 3 0 22Q-3 3-16 0Q-3-3 0-22Z" fill="#efb452" stroke="#e0a043" stroke-width="2"/></defs>
    <use href="#shine" transform="translate(65 106) rotate(-9) scale(1.1)"/><use href="#shine" transform="translate(94 77) scale(.48)"/>
    <use href="#shine" transform="translate(473 273) rotate(9) scale(1.2)"/><use href="#shine" transform="translate(443 303) scale(.57)"/>
    <g stroke="#79906d" stroke-width="6" fill="none" stroke-linecap="round">
        <path d="M24 237l26 5M38 278l19-10M462 157l21-14M474 183l26-3"/>
    </g>
    <g fill="#de8a76"><path d="M409 78C386 57 379 41 390 35Q403 28 410 50Q431 23 439 39Q446 54 409 78Z" transform="translate(36 -11) rotate(14 410 55)"/>
    <path transform="translate(-10 9)" d="M82 333Q50 319 60 308Q66 301 76 311Q83 292 92 300Q102 307 82 333Z"/></g>
</svg>`;
