import { CERTIFICATE_BADGE_SVG } from './certificate-art.js';

/** Read-only celebration: mission scoring and progression remain owned by the game. */
export function certificateSummary(state, stars) {
  if (state?.phase !== 'complete' || !state.homecoming?.completed || !state.mission?.flags?.returnedToEarth) return null;
  if (!Number.isInteger(stars) || stars < 1 || stars > 3) return null;
  return {
    stars,
    message: `Congratulations! You successfully completed the rescue mission with ${stars} ${stars === 1 ? 'star' : 'stars'}.`,
    encouragement: 'Your curiosity, teamwork, and courage brought the crew home. Keep exploring. Your next discovery is waiting!',
  };
}

const escapeXml = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[character]));
function lines(text, limit) {
  const result = [''];
  for (const word of text.split(/\s+/)) {
    const last = result.length - 1;
    if (result[last] && result[last].length + word.length + 1 > limit) result.push(word);
    else result[last] += (result[last] ? ' ' : '') + word;
  }
  return result;
}

/** Self-contained vector layout; its PNG export needs no network, fonts or screenshot library. */
export function certificateSvg(result) {
  const text = (value, y, size, colour, width, leading) => lines(value, width).map((line, index) =>
    `<text x="1200" y="${y + index * leading}" text-anchor="middle" font-size="${size}" fill="${colour}">${escapeXml(line)}</text>`).join('');
  const badge = CERTIFICATE_BADGE_SVG.replace('<svg ', '<svg x="880" y="145" width="640" height="320" ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1700" viewBox="0 0 2400 1700">
    <rect width="2400" height="1700" fill="#20333c"/><rect x="45" y="45" width="2310" height="1610" rx="26" fill="none" stroke="#f1d79b" stroke-width="5"/>
    <rect x="75" y="75" width="2250" height="1550" rx="20" fill="none" stroke="#9bbdb4" stroke-width="2"/>
    <g font-family="Trebuchet MS,Arial,sans-serif">
    ${text('CERTIFICATE OF COMPLETION',130,35,'#f1d79b',70,50)}${badge}
    ${text('Mission complete!',565,112,'#fff1d7',50,120)}
    ${text('AWARDED TO OUR JUNIOR ASTRONAUT',650,36,'#bdd8cf',60,50)}
    ${text('★'.repeat(result.stars)+'☆'.repeat(3-result.stars),820,140,'#f6d38b',10,140)}
    ${text(result.message,970,64,'#fff1d7',59,86)}
    ${text(result.encouragement,1230,45,'#d0ded7',78,64)}
    <path d="M300 1440H2100" stroke="#9bbdb4" stroke-width="2"/>
    ${text('Red Horizon · Junior Astronaut Mission Trainer',1525,34,'#bdd8cf',80,40)}
    ${text('Game achievement · Inspired by NASA science',1580,28,'#bdd8cf',90,40)}
    </g></svg>`;
}

async function saveCertificate(result, document) {
  const window = document.defaultView, url = window.URL;
  const svgUrl = url.createObjectURL(new Blob([certificateSvg(result)], {type:'image/svg+xml;charset=utf-8'}));
  try {
    const image = new window.Image(); image.src = svgUrl; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = 2400; canvas.height = 1700;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image export unavailable');
    context.drawImage(image, 0, 0);
    const picture = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!picture) throw new Error('Image export unavailable');
    const pngUrl = url.createObjectURL(picture), link = document.createElement('a');
    link.href = pngUrl; link.download = `red-horizon-certificate-${result.stars}-${result.stars === 1 ? 'star' : 'stars'}.png`;
    document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => url.revokeObjectURL(pngUrl), 1000);
  } finally { url.revokeObjectURL(svgUrl); }
}

export function createCompletionCertificate(dialog, { starsFor, celebrate, dismiss }) {
  const document = dialog.ownerDocument;
  let seenMission = null, displayedResult = null;
  const download = document.getElementById('certificate-download');
  const status = document.getElementById('certificate-download-status');
  document.getElementById('certificate-art').innerHTML = CERTIFICATE_BADGE_SVG;
  download.addEventListener('click', async () => {
    if (!dialog.open || !displayedResult || download.disabled) return;
    download.disabled = true; status.textContent = 'Making your certificate…';
    try {
      await saveCertificate(displayedResult, document);
      status.textContent = 'Your picture is ready. Check your downloads!';
    } catch {
      status.textContent = 'The download did not work. Please try again.';
    } finally { download.disabled = false; }
  });
  function show(state, withCelebration = false) {
    const result = certificateSummary(state, starsFor(state));
    if (!result || dialog.open) return false;
    document.getElementById('certificate-message').textContent = result.message;
    document.getElementById('certificate-encouragement').textContent = result.encouragement;
    const stars = document.getElementById('certificate-stars');
    stars.textContent = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
    stars.setAttribute('aria-label', `${result.stars} of 3 mission stars`);
    displayedResult = result; status.textContent = '';
    dialog.showModal(); seenMission = state.mission;
    document.getElementById('certificate-title').focus({ preventScroll: true });
    if (withCelebration) celebrate();
    return true;
  }
  document.getElementById('certificate-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', dismiss);
  return {
    show,
    update(state, ready) {
      if (state.phase !== 'complete') {
        seenMission = null;
        if (dialog.open) dialog.close();
        return;
      }
      if (ready && seenMission !== state.mission) show(state, true);
    },
  };
}
