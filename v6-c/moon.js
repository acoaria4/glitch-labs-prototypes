// Where the Moon stands relative to the Sun, from the principal terms of the
// lunar and solar theories in Jean Meeus, Astronomical Algorithms (chs. 25, 47).
// Good to a few hundredths of a degree: ample for a phase and an illuminated share.
const rad = Math.PI / 180, wrap = a => ((a % 360) + 360) % 360;

export function elongation(date = new Date()) {
  const T = (date.getTime() / 86400000 + 2440587.5 + 70 / 86400 - 2451545) / 36525;
  const M = (357.5291092 + 35999.0502909 * T) * rad, Mm = (134.9633964 + 477198.8675055 * T) * rad;
  const D = (297.8501921 + 445267.1114034 * T) * rad, F = (93.272095 + 483202.0175233 * T) * rad, sin = Math.sin;
  const sun = 280.46646 + 36000.76983 * T + (1.914602 - .004817 * T) * sin(M) + .019993 * sin(2 * M) + .000289 * sin(3 * M);
  const moon = 218.3164477 + 481267.88123421 * T
    + 6.288774 * sin(Mm) + 1.274027 * sin(2 * D - Mm) + .658314 * sin(2 * D) + .213618 * sin(2 * Mm)
    - .185116 * sin(M) - .114332 * sin(2 * F) + .058793 * sin(2 * D - 2 * Mm) + .057066 * sin(2 * D - M - Mm)
    + .053322 * sin(2 * D + Mm) + .045758 * sin(2 * D - M) - .040923 * sin(M - Mm) - .03472 * sin(D)
    - .030383 * sin(M + Mm) + .015327 * sin(2 * D - 2 * F) - .012528 * sin(Mm + 2 * F) + .01098 * sin(Mm - 2 * F)
    + .010675 * sin(4 * D - Mm) + .010034 * sin(3 * Mm) + .008548 * sin(4 * D - 2 * Mm);
  return wrap(moon - sun);
}

const names = ['Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
// Each lunar day, or tithi, is twelve degrees of that angle.
export function lunarDay(degrees) {
  const e = Math.min(359.999, Math.max(0, degrees)), day = Math.floor(e / 12) + 1, half = e < 180;
  const lit = Math.round(50 * (1 - Math.cos(e * rad)));
  const name = day === 15 ? 'Purnima' : day === 30 ? 'Amavasya' : `${half ? 'Shukla' : 'Krishna'} ${names[(day - 1) % 15]}`;
  const phase = lit < 2 ? 'New moon' : lit > 98 ? 'Full moon' : Math.abs(e - 90) < 6 ? 'First quarter' : Math.abs(e - 270) < 6 ? 'Last quarter'
    : `${half ? 'Waxing' : 'Waning'} ${lit < 50 ? 'crescent' : 'gibbous'}`;
  return { day, name, phase, lit };
}
