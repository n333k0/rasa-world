// Which scenes each kind of account has. A route that isn't listed for an account doesn't exist for it.
import { SCENES as BASE, DIRS, planFor } from './scenes.js?v=13';

const pick = (...names) => Object.fromEntries(names.map(n => [n, BASE[n]]));
export const ROUTES = {
  hq: pick('home', 'briefs', 'events', 'event', 'creative', 'venues', 'talent', 'audience', 'partners', 'live', 'insights', 'crew', 'connections'),
  brand: {}, agency: {}, organizer: {}, sponsor: {}, venue: {}, supplier: {}, guest: {},
};
// portal modules add their scenes here: reg(['brand','agency'], 'files', scene)
export const reg = (kinds, name, scene) => [].concat(kinds).forEach(k => { ROUTES[k][name] = scene; });
export const liveScene = () => ROUTES.hq.live;
export { DIRS, planFor };
